/**
 * One frame, captured at any size: time stands still, the canvas is drawn
 * again tile by tile, and each band of rows is handed to a sink.
 */

import { capturing } from "./canvas-size.js";
import { cover } from "./cover.js";
import { downsample } from "./downsample.js";
import { createLayers } from "./layers.js";
import { pngSink } from "./sinks/png.js";

/**
 * Where captured rows go. `start` gets the final size, `write` gets RGBA rows
 * top to bottom (straight alpha; the buffer is reused once `write` returns),
 * and whatever `finish` returns is added to the capture's result.
 *
 * @template T
 * @typedef {object} Sink
 * @property {(size: { width: number, height: number }) => void | Promise<void>} start
 * @property {(rows: Uint8ClampedArray, count: number) => void | Promise<void>} write
 * @property {() => T | Promise<T>} finish
 */

/**
 * @typedef {object} CaptureOptions
 * @property {number} [scale] Times bigger than the canvas. Default 4.
 * @property {number} [supersample] Extra samples per side for each output pixel, for smoother edges. Default 2.
 * @property {number} [tileSize] Largest tile drawn at once, in pixels. Default 2048.
 * @property {Sink<any>} [sink] Where the picture goes. Default `pngSink()`.
 * @property {() => void} [redraw] Draws the current frame. Default: run the app's animation frame callbacks again.
 * @property {(progress: number) => void} [onProgress] Called after each tile, from 0 to 1.
 * @property {AbortSignal} [signal] Stops the capture.
 */

/**
 * @typedef {object} CaptureInfo
 * @property {number} width
 * @property {number} height
 * @property {string[]} warnings Why parts of the picture may not be sharper than the screen.
 */

const BAND_BYTES = 64 << 20;

const whole = (value, fallback) => {
    const n = Math.floor(Number(value ?? fallback));
    return Number.isFinite(n) ? Math.max(1, n) : fallback;
};
const NO_REDRAW = "The app didn't redraw, so the picture is the screen image enlarged.";

/** Sizes of the full picture, its tiles and the output. */
export function planTiles({ width, height, scale, supersample, tileSize }) {
    const factor = scale * supersample;
    const fullWidth = width * factor;
    const fullHeight = height * factor;
    const tileWidth = Math.min(tileSize, fullWidth);
    let tileHeight = Math.min(tileSize, fullHeight, Math.floor(BAND_BYTES / (fullWidth * 4)));
    tileHeight = Math.max(supersample, tileHeight - (tileHeight % supersample));
    return { factor, fullWidth, fullHeight, tileWidth, tileHeight, outWidth: width * scale, outHeight: height * scale };
}

export function createCapture({ win, clock, size, context2d, contextWebgl }) {
    let busy = false;

    /**
     * @param {HTMLCanvasElement} canvas
     * @param {CaptureOptions} [options]
     */
    return async function capture(canvas, options = {}) {
        const found = size.contextOf(canvas);
        if (!found) throw new Error("This canvas has no 2D or WebGL context to capture.");
        if (busy) throw new Error("Another capture is still running.");
        const [width, height] = size.realSize(canvas);
        if (!width || !height) throw new Error("The canvas has no pixels to capture.");

        busy = true;
        const wasPaused = clock.paused;
        try {
            return await captureFrame(canvas, found, width, height, options);
        } finally {
            if (!wasPaused) clock.resume();
            busy = false;
        }
    };

    async function captureFrame(canvas, { kind, context }, width, height, options) {
        const webgl = kind !== "2d";
        const scale = whole(options.scale, 4);
        const supersample = whole(options.supersample, 2);
        const sink = options.sink ?? pngSink();
        let tileSize = Math.max(supersample, whole(options.tileSize, 2048));
        if (webgl) tileSize = Math.min(tileSize, contextWebgl.largestTile(context));
        const plan = planTiles({ width, height, scale, supersample, tileSize });

        const redraw = options.redraw ?? (() => clock.redraw());
        clock.pause();

        // The picture as it is now: shown on the page meanwhile, and used where the app doesn't redraw.
        const screen = new OffscreenCanvas(width, height);
        if (webgl) redraw();
        screen.getContext("2d").drawImage(canvas, 0, 0);

        const warnings = new Set();
        const state = {
            scale: plan.factor,
            width,
            height,
            x: 0,
            y: 0,
            tileWidth: plan.tileWidth,
            tileHeight: plan.tileHeight,
            draws: 0,
            sources: new Set(),
            warnings,
        };
        const appState = webgl ? null : context2d.saveState(context);
        const layers = webgl ? null : createLayers({ size, context2d, scale: plan.factor, warnings });
        let uncover = () => {};

        const moveTo = (x, y) => {
            state.x = x;
            state.y = y;
            if (webgl) return contextWebgl.refresh(context);
            context2d.moveTo(context, state, x, y);
            context2d.clear(context, plan.tileWidth, plan.tileHeight);
        };

        const drawFrame = () => {
            for (const s of [state, ...(layers?.states() ?? [])]) s.draws = 0;
            redraw();
            if (state.draws || options.redraw) return;
            // Many apps only draw when the window changes size.
            win.dispatchEvent(new Event("resize"));
            if (!state.draws) redraw();
        };

        try {
            uncover = await cover(canvas, screen);
            if (webgl) contextWebgl.begin(context);
            capturing.set(canvas, state);
            size.setRealSize(canvas, plan.tileWidth, plan.tileHeight);
            if (webgl) contextWebgl.refresh(context);
            else context2d.restoreState(context, appState);

            if (layers) findLayers({ win, state, layers, moveTo, drawFrame });

            await sink.start({ width: plan.outWidth, height: plan.outHeight });
            const lost = () => webgl && context.isContextLost();
            await drawTiles({
                canvas,
                plan,
                supersample,
                state,
                moveTo,
                drawFrame,
                screen,
                sink,
                options,
                clock,
                lost,
            });

            if (state.width !== width || state.height !== height) {
                warnings.add("The app resized the canvas during the capture.");
            }
            const result = await sink.finish();
            return { ...result, width: plan.outWidth, height: plan.outHeight, warnings: [...warnings] };
        } finally {
            capturing.delete(canvas);
            layers?.restore();
            size.setRealSize(canvas, state.width, state.height);
            if (webgl) {
                contextWebgl.refresh(context);
                redraw();
            } else {
                context2d.paint(context, screen, state.width, state.height);
                context2d.restoreState(context, appState);
            }
            uncover();
        }
    }
}

/**
 * Draws once to find the layers and enlarges them, then again for layers
 * inside layers. Layers the app painted once and never redraws get a resize
 * event, which is when most apps paint them again.
 */
function findLayers({ win, state, layers, moveTo, drawFrame }) {
    let resized = false;
    for (let round = 0; round < 4; round++) {
        moveTo(0, 0);
        drawFrame();
        const before = layers.states().length;
        for (const s of [state, ...layers.states()]) s.sources.forEach(layers.adopt);
        if (layers.states().length > before) continue;
        if (resized || layers.states().every((layer) => layer.draws)) return;
        win.dispatchEvent(new Event("resize"));
        resized = true;
    }
}

async function drawTiles({ canvas, plan, supersample, state, moveTo, drawFrame, screen, sink, options, clock, lost }) {
    const { fullWidth, fullHeight, tileWidth, tileHeight } = plan;
    const scratch = new OffscreenCanvas(tileWidth, tileHeight).getContext("2d", { willReadFrequently: true });
    const band = new Uint8ClampedArray(fullWidth * tileHeight * 4);
    const out = supersample > 1 ? new Uint8ClampedArray(plan.outWidth * (tileHeight / supersample) * 4) : band;
    const tiles = Math.ceil(fullWidth / tileWidth) * Math.ceil(fullHeight / tileHeight);
    let done = 0;

    for (let y = 0; y < fullHeight; y += tileHeight) {
        const rows = Math.min(tileHeight, fullHeight - y);
        for (let x = 0; x < fullWidth; x += tileWidth) {
            options.signal?.throwIfAborted();
            const columns = Math.min(tileWidth, fullWidth - x);
            moveTo(x, y);
            drawFrame();
            if (lost()) throw new Error("The WebGL context was lost during the capture.");

            scratch.clearRect(0, 0, tileWidth, tileHeight);
            if (state.draws) {
                scratch.drawImage(canvas, 0, 0);
            } else {
                state.warnings.add(NO_REDRAW);
                scratch.imageSmoothingQuality = "high";
                scratch.drawImage(screen, -x, -y, fullWidth, fullHeight);
            }
            const pixels = scratch.getImageData(0, 0, columns, rows).data;
            for (let row = 0; row < rows; row++) {
                band.set(pixels.subarray(row * columns * 4, (row + 1) * columns * 4), (row * fullWidth + x) * 4);
            }

            options.onProgress?.(++done / tiles);
            await clock.sleep();
        }
        if (supersample > 1) downsample(band, fullWidth, rows, supersample, out);
        await sink.write(out, rows / supersample);
    }
}
