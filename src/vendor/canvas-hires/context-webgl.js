/**
 * WebGL and WebGL 2: shaders are rewritten as the app compiles them (see
 * shaders.js), and every draw on the screen gets the uniforms and viewport
 * of the current tile. No knowledge of the engine or the camera is needed.
 */

import { capturing } from "./canvas-size.js";
import {
    FRAGMENT_UNIFORM,
    VERTEX_UNIFORM,
    rewriteFragmentShader,
    rewriteVertexShader,
    tileViewport,
} from "./shaders.js";

const GL = {
    FRAGMENT_SHADER: 0x8b30,
    VERTEX_SHADER: 0x8b31,
    FRAMEBUFFER: 0x8d40,
    DRAW_FRAMEBUFFER: 0x8ca9,
    FRAMEBUFFER_BINDING: 0x8ca6,
    CURRENT_PROGRAM: 0x8b8d,
    VIEWPORT: 0x0ba2,
    SCISSOR_BOX: 0x0c10,
    MAX_VIEWPORT_DIMS: 0x0d3a,
    MAX_RENDERBUFFER_SIZE: 0x84e8,
};

const DRAWS = ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements"];

const shaderTypes = new WeakMap();
const programs = new WeakMap();
const states = new WeakMap();

function stateOf(gl) {
    let state = states.get(gl);
    if (!state) {
        state = { viewport: null, scissor: null, framebuffer: null, program: null, realViewport: "" };
        states.set(gl, state);
    }
    return state;
}

const captureOf = (gl) => (gl.canvas ? capturing.get(gl.canvas) : undefined);

/** The tile in WebGL terms: y counts from the bottom. */
function tileOf(capture) {
    const { scale, x, y, tileWidth, tileHeight, height } = capture;
    return { scale, x, y: height * scale - y - tileHeight, tileWidth, tileHeight };
}

function same(a, b) {
    return a.length === b.length && a.every((value, i) => value === b[i]);
}

function patchPrototype(proto) {
    const real = {};
    for (const name of [
        "createShader",
        "shaderSource",
        "linkProgram",
        "useProgram",
        "viewport",
        "scissor",
        "bindFramebuffer",
        "getParameter",
        "getExtension",
        "readPixels",
        "uniform1f",
        "uniform3f",
        "uniform4f",
    ]) {
        real[name] = proto[name];
    }

    function setUniform(gl, info, key, values) {
        const slot = info[key];
        if (!slot.location || same(slot.last, values)) return;
        if (values.length === 1) real.uniform1f.call(gl, slot.location, values[0]);
        else if (values.length === 3) real.uniform3f.call(gl, slot.location, ...values);
        else real.uniform4f.call(gl, slot.location, ...values);
        slot.last = values;
    }

    function setViewport(gl, state, viewport) {
        const key = viewport.join();
        if (key === state.realViewport) return;
        real.viewport.call(gl, ...viewport);
        state.realViewport = key;
    }

    function applyScissor(gl) {
        const state = stateOf(gl);
        if (!state.scissor) return;
        const capture = captureOf(gl);
        if (!capture || state.framebuffer) return real.scissor.call(gl, ...state.scissor);
        const tile = tileOf(capture);
        const [sx, sy, sw, sh] = state.scissor;
        const left = Math.max(0, sx * tile.scale - tile.x);
        const bottom = Math.max(0, sy * tile.scale - tile.y);
        const right = Math.min(tile.tileWidth, (sx + sw) * tile.scale - tile.x);
        const top = Math.min(tile.tileHeight, (sy + sh) * tile.scale - tile.y);
        real.scissor.call(gl, left, bottom, Math.max(0, right - left), Math.max(0, top - bottom));
    }

    function beforeDraw(gl) {
        const state = stateOf(gl);
        const capture = captureOf(gl);
        const onScreen = capture && !state.framebuffer;
        const info = state.program && programs.get(state.program);
        if (capture) capture.draws++;

        if (!onScreen) {
            if (state.viewport) setViewport(gl, state, state.viewport);
            if (info) {
                setUniform(gl, info, "clip", [0, 0, 0, 0]);
                setUniform(gl, info, "pixel", [0, 0, 0]);
                setUniform(gl, info, "point", [0]);
            }
            return;
        }

        const tile = tileOf(capture);
        const viewport = state.viewport ?? [0, 0, capture.width, capture.height];
        if (info?.clip.location) {
            const fit = tileViewport(viewport, tile);
            setViewport(gl, state, fit.viewport);
            setUniform(gl, info, "clip", fit.clip);
        } else {
            // A shader compiled before install(): move the viewport instead, which works up to
            // the GPU's largest viewport.
            capture.warnings.add("Some shaders were compiled before install(), so very large sizes may break.");
            const [vx, vy, vw, vh] = viewport;
            setViewport(gl, state, [
                vx * tile.scale - tile.x,
                vy * tile.scale - tile.y,
                vw * tile.scale,
                vh * tile.scale,
            ]);
        }
        if (info) {
            setUniform(gl, info, "pixel", [tile.x, tile.y, 1 / tile.scale - 1]);
            setUniform(gl, info, "point", [tile.scale - 1]);
        }
    }

    proto.createShader = function (type) {
        const shader = real.createShader.call(this, type);
        if (shader) shaderTypes.set(shader, type);
        return shader;
    };

    proto.shaderSource = function (shader, source) {
        const type = shaderTypes.get(shader);
        let rewritten = String(source);
        if (type === GL.VERTEX_SHADER) rewritten = rewriteVertexShader(rewritten);
        if (type === GL.FRAGMENT_SHADER) rewritten = rewriteFragmentShader(rewritten);
        return real.shaderSource.call(this, shader, rewritten);
    };

    proto.linkProgram = function (program) {
        real.linkProgram.call(this, program);
        const slot = (name) => ({ location: this.getUniformLocation(program, name), last: [0] });
        programs.set(program, {
            clip: { ...slot(VERTEX_UNIFORM), last: [0, 0, 0, 0] },
            pixel: { ...slot(FRAGMENT_UNIFORM), last: [0, 0, 0] },
            point: slot(`${VERTEX_UNIFORM}_scale`),
        });
    };

    proto.useProgram = function (program) {
        stateOf(this).program = program;
        return real.useProgram.call(this, program);
    };

    proto.viewport = function (x, y, width, height) {
        const state = stateOf(this);
        state.viewport = [x, y, width, height];
        if (!captureOf(this)) setViewport(this, state, state.viewport);
    };

    proto.scissor = function (x, y, width, height) {
        stateOf(this).scissor = [x, y, width, height];
        applyScissor(this);
    };

    proto.bindFramebuffer = function (target, framebuffer) {
        real.bindFramebuffer.call(this, target, framebuffer);
        if (target !== GL.FRAMEBUFFER && target !== GL.DRAW_FRAMEBUFFER) return;
        stateOf(this).framebuffer = framebuffer ?? null;
        if (captureOf(this)) applyScissor(this);
    };

    proto.getParameter = function (name) {
        const state = stateOf(this);
        if (captureOf(this)) {
            if (name === GL.VIEWPORT && state.viewport) return new Int32Array(state.viewport);
            if (name === GL.SCISSOR_BOX && state.scissor) return new Int32Array(state.scissor);
        }
        return real.getParameter.call(this, name);
    };

    proto.readPixels = function (...args) {
        const capture = captureOf(this);
        if (capture && !stateOf(this).framebuffer) {
            capture.warnings.add("The app reads pixels back from the canvas, so some parts may differ.");
        }
        return real.readPixels.apply(this, args);
    };

    for (const name of [...DRAWS, "clear"]) {
        const draw = proto[name];
        if (!draw) continue;
        proto[name] = function (...args) {
            beforeDraw(this);
            return draw.apply(this, args);
        };
    }

    // WebGL 1 draws instances through an extension.
    const patchedExtensions = new WeakSet();
    proto.getExtension = function (name) {
        const extension = real.getExtension.call(this, name);
        if (extension && /^angle_instanced_arrays$/i.test(name) && !patchedExtensions.has(extension)) {
            patchedExtensions.add(extension);
            for (const method of ["drawArraysInstancedANGLE", "drawElementsInstancedANGLE"]) {
                const draw = extension[method].bind(extension);
                extension[method] = (...args) => {
                    beforeDraw(this);
                    return draw(...args);
                };
            }
        }
        return extension;
    };

    for (const [name, key] of [
        ["drawingBufferWidth", "width"],
        ["drawingBufferHeight", "height"],
    ]) {
        const property = Object.getOwnPropertyDescriptor(proto, name);
        Object.defineProperty(proto, name, {
            configurable: true,
            enumerable: true,
            get() {
                const capture = captureOf(this);
                return capture ? capture[key] : property.get.call(this);
            },
        });
    }

    return {
        /** Reads the app's current state before a capture starts. */
        begin(gl) {
            const state = stateOf(gl);
            state.viewport = Array.from(real.getParameter.call(gl, GL.VIEWPORT));
            state.scissor = Array.from(real.getParameter.call(gl, GL.SCISSOR_BOX));
            state.framebuffer = real.getParameter.call(gl, GL.FRAMEBUFFER_BINDING) ?? null;
            state.program = real.getParameter.call(gl, GL.CURRENT_PROGRAM) ?? null;
            state.realViewport = "";
        },
        /** Re-applies viewport and scissor after the tile or the capture changed. */
        refresh(gl) {
            const state = stateOf(gl);
            state.realViewport = "";
            if (!captureOf(gl) && state.viewport) setViewport(gl, state, state.viewport);
            applyScissor(gl);
        },
        largestTile(gl) {
            const [width, height] = real.getParameter.call(gl, GL.MAX_VIEWPORT_DIMS);
            return Math.min(width, height, real.getParameter.call(gl, GL.MAX_RENDERBUFFER_SIZE));
        },
    };
}

/** @param {Window & typeof globalThis} win */
export function patchContextWebgl(win) {
    const patched = new Map();
    for (const Context of [win.WebGLRenderingContext, win.WebGL2RenderingContext]) {
        if (Context) patched.set(Context.prototype, patchPrototype(Context.prototype));
    }
    const of = (gl) => patched.get(Object.getPrototypeOf(gl));
    return {
        begin: (gl) => of(gl).begin(gl),
        refresh: (gl) => of(gl).refresh(gl),
        largestTile: (gl) => of(gl).largestTile(gl),
    };
}
