/**
 * Canvas 2D: while capturing, every transform the app sets is multiplied by
 * "scale up, then move to the current tile". The browser then draws shapes,
 * text and gradients at full size, straight from the app's own calls.
 *
 * Layers (other 2D canvases the app draws into the captured one) are scaled
 * up whole, and reads from them are mapped back to the app's coordinates.
 */

import { capturing } from "./canvas-size.js";

const STATE = [
    "fillStyle",
    "strokeStyle",
    "lineWidth",
    "lineCap",
    "lineJoin",
    "miterLimit",
    "lineDashOffset",
    "font",
    "textAlign",
    "textBaseline",
    "direction",
    "letterSpacing",
    "wordSpacing",
    "fontKerning",
    "fontStretch",
    "fontVariantCaps",
    "textRendering",
    "globalAlpha",
    "globalCompositeOperation",
    "imageSmoothingEnabled",
    "imageSmoothingQuality",
    "shadowBlur",
    "shadowColor",
    "shadowOffsetX",
    "shadowOffsetY",
    "filter",
];

const DRAWS = ["fill", "stroke", "fillRect", "strokeRect", "clearRect", "fillText", "strokeText"];
const IDENTITY = [1, 0, 0, 1, 0, 0];

const stateOf = (ctx) => capturing.get(ctx.canvas);

const toReal = ({ scale, x, y }, [a, b, c, d, e, f]) => [
    a * scale,
    b * scale,
    c * scale,
    d * scale,
    e * scale - x,
    f * scale - y,
];

const toApp = ({ scale, x, y }, m) =>
    new DOMMatrix([m.a / scale, m.b / scale, m.c / scale, m.d / scale, (m.e + x) / scale, (m.f + y) / scale]);

function matrixFrom(args) {
    if (args.length >= 6) return args.slice(0, 6).map(Number);
    const m = DOMMatrix.fromMatrix(args[0] ?? {});
    return [m.a, m.b, m.c, m.d, m.e, m.f];
}

/** The state of a scaled-up layer, if `source` is one. */
function layerOf(source) {
    const state = source && capturing.get(source);
    return state?.layer ? state : undefined;
}

function patchPrototype(proto, isCanvas) {
    const real = {};
    for (const name of [
        "setTransform",
        "getTransform",
        "reset",
        "putImageData",
        "getImageData",
        "drawImage",
        "createPattern",
    ]) {
        real[name] = proto[name];
    }

    proto.setTransform = function (...args) {
        const state = stateOf(this);
        if (!state) return real.setTransform.apply(this, args);
        const m = matrixFrom(args);
        if (m.every(Number.isFinite)) real.setTransform.apply(this, toReal(state, m));
    };

    proto.resetTransform = function () {
        this.setTransform(...IDENTITY);
    };

    proto.getTransform = function () {
        const state = stateOf(this);
        const m = real.getTransform.call(this);
        return state ? toApp(state, m) : m;
    };

    if (real.reset) {
        proto.reset = function () {
            real.reset.call(this);
            if (stateOf(this)) this.resetTransform();
        };
    }

    // putImageData ignores the transform, so it is drawn as an image instead.
    proto.putImageData = function (image, dx, dy, ...dirty) {
        const state = stateOf(this);
        if (!state) return real.putImageData.call(this, image, dx, dy, ...dirty);
        state.draws++;
        const copy = new OffscreenCanvas(image.width, image.height);
        copy.getContext("2d").putImageData(image, 0, 0, ...dirty);
        this.save();
        this.setTransform(...IDENTITY);
        this.globalAlpha = 1;
        this.globalCompositeOperation = "copy";
        this.filter = "none";
        this.shadowColor = "transparent";
        this.beginPath();
        this.rect(dx, dy, image.width, image.height);
        this.clip();
        real.drawImage.call(this, copy, dx, dy);
        this.restore();
    };

    proto.getImageData = function (sx, sy, sw, sh, ...rest) {
        const state = stateOf(this);
        if (!state) return real.getImageData.call(this, sx, sy, sw, sh, ...rest);
        if (!state.layer) {
            state.warnings.add("The app reads pixels back from the canvas, so some parts may differ.");
            return real.getImageData.call(this, sx, sy, sw, sh, ...rest);
        }
        // A scaled-up layer: shrink the area back to the size the app asked for.
        const [width, height] = [Math.abs(sw), Math.abs(sh)];
        const out = new OffscreenCanvas(width, height).getContext("2d");
        out.imageSmoothingQuality = "high";
        out.drawImage(this.canvas, sx, sy, sw, sh, 0, 0, width, height); // drawImage maps layer coordinates itself
        return out.getImageData(0, 0, width, height, ...rest);
    };

    proto.drawImage = function (source, ...args) {
        const state = stateOf(this);
        if (state) {
            state.draws++;
            if (isCanvas(source) && source !== this.canvas) state.sources.add(source);
        }
        const layer = layerOf(source);
        if (layer) {
            if (args.length === 2) args.push(layer.width, layer.height);
            else if (args.length === 8) for (let i = 0; i < 4; i++) args[i] *= layer.scale;
        }
        return real.drawImage.call(this, source, ...args);
    };

    proto.createPattern = function (source, repetition) {
        const pattern = real.createPattern.call(this, source, repetition);
        const layer = layerOf(source);
        if (pattern && layer) pattern.setTransform(new DOMMatrix().scale(1 / layer.scale));
        return pattern;
    };

    // Shadows ignore the transform, so they are scaled by hand.
    for (const name of ["shadowBlur", "shadowOffsetX", "shadowOffsetY"]) {
        const property = Object.getOwnPropertyDescriptor(proto, name);
        Object.defineProperty(proto, name, {
            configurable: true,
            enumerable: true,
            get() {
                const state = stateOf(this);
                const value = property.get.call(this);
                return state ? value / state.scale : value;
            },
            set(value) {
                const state = stateOf(this);
                property.set.call(this, state ? Number(value) * state.scale : value);
            },
        });
    }

    for (const name of DRAWS) {
        const draw = proto[name];
        proto[name] = function (...args) {
            const state = stateOf(this);
            if (state) state.draws++;
            return draw.apply(this, args);
        };
    }

    return real;
}

/** @param {Window & typeof globalThis} win */
export function patchContext2d(win) {
    const isCanvas = (source) =>
        source instanceof win.HTMLCanvasElement || (win.OffscreenCanvas && source instanceof win.OffscreenCanvas);

    const reals = new Map();
    for (const Context of [win.CanvasRenderingContext2D, win.OffscreenCanvasRenderingContext2D]) {
        if (Context) reals.set(Context.prototype, patchPrototype(Context.prototype, isCanvas));
    }

    // Runs `draw` on the real buffer with no transform at all.
    function onRealBuffer(ctx, draw) {
        const transform = ctx.getTransform();
        reals.get(Object.getPrototypeOf(ctx)).setTransform.call(ctx, ...IDENTITY);
        ctx.save();
        draw(reals.get(Object.getPrototypeOf(ctx)));
        ctx.restore();
        ctx.setTransform(transform);
    }

    return {
        /** Everything a resize would reset, as the app sees it. */
        saveState(ctx) {
            const state = { transform: ctx.getTransform(), lineDash: ctx.getLineDash() };
            for (const name of STATE) if (name in ctx) state[name] = ctx[name];
            return state;
        },
        restoreState(ctx, state) {
            for (const name of STATE) if (name in state) ctx[name] = state[name];
            ctx.setLineDash(state.lineDash);
            ctx.setTransform(state.transform);
        },
        /** Moves to another tile and keeps the app's current transform. */
        moveTo(ctx, state, x, y) {
            const transform = ctx.getTransform();
            state.x = x;
            state.y = y;
            ctx.setTransform(transform);
        },
        /** Clears the real buffer. */
        clear(ctx, width, height) {
            onRealBuffer(ctx, () => ctx.clearRect(0, 0, width, height));
        },
        /** Replaces the real buffer with an image, stretched to fit. */
        paint(ctx, image, width, height) {
            onRealBuffer(ctx, (real) => {
                ctx.globalAlpha = 1;
                ctx.globalCompositeOperation = "copy";
                ctx.filter = "none";
                ctx.shadowColor = "transparent";
                ctx.imageSmoothingQuality = "high";
                real.drawImage.call(ctx, image, 0, 0, width, height);
            });
        },
    };
}
