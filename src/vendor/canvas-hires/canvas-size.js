/**
 * While a canvas is captured, the app keeps seeing the size it set, but the
 * real drawing buffer is something else: one tile of the big picture for the
 * captured canvas, or a scaled-up copy for a layer drawn into it.
 */

/** Canvas being captured -> its capture state. */
export const capturing = new WeakMap();

/** Canvas -> the context the app drew with. */
export const contexts = new WeakMap();

const KINDS = { "2d": "2d", webgl: "webgl", "experimental-webgl": "webgl", webgl2: "webgl2" };

/**
 * @param {Window & typeof globalThis} win
 * @param {(canvas: HTMLCanvasElement | OffscreenCanvas, state: any) => void} onAppResize
 */
export function patchCanvasSize(win, onAppResize) {
    const sizes = new Map();

    for (const Canvas of [win.HTMLCanvasElement, win.OffscreenCanvas]) {
        if (!Canvas) continue;
        const proto = Canvas.prototype;
        const width = Object.getOwnPropertyDescriptor(proto, "width");
        const height = Object.getOwnPropertyDescriptor(proto, "height");
        sizes.set(proto, { width, height });

        for (const [name, real] of [
            ["width", width],
            ["height", height],
        ]) {
            Object.defineProperty(proto, name, {
                configurable: true,
                enumerable: true,
                get() {
                    const state = capturing.get(this);
                    return state ? state[name] : real.get.call(this);
                },
                set(value) {
                    const state = capturing.get(this);
                    if (!state) return real.set.call(this, value);
                    state[name] = Math.max(0, Math.floor(Number(value)) || 0);
                    onAppResize(this, state);
                },
            });
        }

        const getContext = proto.getContext;
        proto.getContext = function (type, ...rest) {
            const context = getContext.call(this, type, ...rest);
            if (context && KINDS[type] && !contexts.has(this)) contexts.set(this, { kind: KINDS[type], context });
            return context;
        };
    }

    const sizeOf = (canvas) => sizes.get(Object.getPrototypeOf(canvas)) ?? sizes.get(win.HTMLCanvasElement.prototype);

    return {
        /** Sets the real buffer size, which also clears it, as any resize does. */
        setRealSize(canvas, width, height) {
            const real = sizeOf(canvas);
            real.width.set.call(canvas, width);
            real.height.set.call(canvas, height);
        },
        realSize(canvas) {
            const real = sizeOf(canvas);
            return [real.width.get.call(canvas), real.height.get.call(canvas)];
        },
        /** Finds the context of a canvas made before install(). */
        contextOf(canvas) {
            if (!contexts.has(canvas)) {
                for (const type of ["2d", "webgl2", "webgl"]) {
                    if (canvas.getContext(type)) break;
                }
            }
            return contexts.get(canvas);
        },
    };
}
