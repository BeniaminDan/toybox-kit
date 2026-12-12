import { createCapture } from "./capture.js";
import { patchCanvasSize, contexts } from "./canvas-size.js";
import { createClock } from "./clock.js";
import { patchContext2d } from "./context-2d.js";
import { patchContextWebgl } from "./context-webgl.js";

/**
 * @typedef {import("./capture.js").CaptureOptions} CaptureOptions
 * @typedef {import("./capture.js").CaptureInfo} CaptureInfo
 * @typedef {import("./clock.js").Clock} Clock
 */

/**
 * @typedef {CaptureOptions & { fps?: number, frames: number }} FramesOptions
 *   `fps` defaults to 60. The first frame is the current instant.
 */

/**
 * @typedef {object} Hires
 * @property {(canvas?: HTMLCanvasElement, options?: CaptureOptions) => Promise<CaptureInfo & Record<string, any>>} capture
 *   Captures one frame. Without a canvas, takes the biggest one on the page.
 * @property {(canvas?: HTMLCanvasElement, options?: FramesOptions) => AsyncGenerator<CaptureInfo & { index: number, time: number } & Record<string, any>>} frames
 *   Captures frames at exact time steps, for video.
 * @property {Clock} clock
 * @property {() => HTMLCanvasElement | null} findCanvas The biggest visible canvas that has a context.
 */

const INSTALLED = Symbol.for("canvas-hires");

/**
 * Prepares the page so its canvases can be drawn again at any size. Call it
 * before the app creates its canvases and shaders. Calling it again returns
 * the same instance.
 *
 * @param {Window & typeof globalThis} [win]
 * @returns {Hires}
 */
export function install(win = globalThis.window) {
    if (win[INSTALLED]) return win[INSTALLED];

    const clock = createClock(win);
    const context2d = patchContext2d(win);
    const contextWebgl = patchContextWebgl(win);
    const size = patchCanvasSize(win, (canvas, state) => {
        if (state.layer) {
            state.tileWidth = state.width * state.scale;
            state.tileHeight = state.height * state.scale;
        }
        size.setRealSize(canvas, state.tileWidth, state.tileHeight);
        const found = contexts.get(canvas);
        if (found?.kind === "2d") found.context.resetTransform();
    });
    const captureFrame = createCapture({ win, clock, size, context2d, contextWebgl });

    function findCanvas() {
        let best = null;
        let bestArea = 0;
        for (const canvas of win.document.querySelectorAll("canvas")) {
            const { width, height } = canvas.getBoundingClientRect();
            if (width * height > bestArea && contexts.has(canvas)) {
                best = canvas;
                bestArea = width * height;
            }
        }
        return best;
    }

    function resolve(canvas) {
        const target = canvas ?? findCanvas();
        if (!target) throw new Error("No canvas found on the page.");
        return target;
    }

    /** @type {Hires} */
    const hires = {
        clock,
        findCanvas,
        capture: (canvas, options) => captureFrame(resolve(canvas), options),
        async *frames(canvas, options) {
            const target = resolve(canvas);
            const { fps = 60, frames, ...rest } = options ?? {};
            if (!(frames > 0)) throw new Error("Say how many frames to capture, e.g. { frames: 120 }.");
            const wasPaused = clock.paused;
            clock.pause();
            try {
                const start = clock.now();
                for (let index = 0; index < frames; index++) {
                    if (index) clock.step(1000 / fps);
                    const frame = await captureFrame(target, rest);
                    yield { ...frame, index, time: clock.now() - start };
                }
            } finally {
                if (!wasPaused) clock.resume();
            }
        },
    };
    win[INSTALLED] = hires;
    return hires;
}
