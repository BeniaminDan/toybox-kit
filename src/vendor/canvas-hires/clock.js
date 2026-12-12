/**
 * The page's clock, replaced so time can stand still. While paused, the same
 * instant can be drawn again and again, or moved forward by exact steps.
 *
 * @typedef {object} Clock
 * @property {() => number} now Current time in milliseconds, like `performance.now()`.
 * @property {boolean} paused
 * @property {() => void} pause
 * @property {() => void} resume
 * @property {(ms: number) => void} step Moves a paused clock forward and draws one frame.
 * @property {() => boolean} redraw Runs the waiting frame callbacks again at the current instant.
 * @property {(ms?: number) => Promise<void>} sleep Waits in real time, even while paused.
 */

/**
 * @param {Window & typeof globalThis} win
 * @returns {Clock}
 */
export function createClock(win) {
    const realFrame = win.requestAnimationFrame.bind(win);
    const realTimeout = win.setTimeout.bind(win);
    const realNow = win.performance.now.bind(win.performance);
    const RealDate = win.Date;
    const epoch = RealDate.now() - realNow();

    let paused = false;
    let frozenAt = 0;
    let offset = 0;
    let callbacks = new Map();
    let lastFrame = new Map();
    let nextId = 1;
    let looping = false;
    let heldTimers = new Map();

    const now = () => (paused ? frozenAt : realNow() - offset);

    function runFrame(time) {
        const due = callbacks;
        callbacks = new Map();
        lastFrame = due;
        for (const callback of due.values()) {
            try {
                callback(time);
            } catch (error) {
                win.reportError?.(error) ?? console.error(error);
            }
        }
    }

    function loop() {
        if (looping || paused) return;
        looping = true;
        realFrame(() => {
            looping = false;
            if (paused) return;
            runFrame(now());
            if (callbacks.size) loop();
        });
    }

    win.requestAnimationFrame = (callback) => {
        const id = nextId++;
        callbacks.set(id, callback);
        loop();
        return id;
    };
    win.cancelAnimationFrame = (id) => callbacks.delete(id);
    win.performance.now = now;

    // Timers that come due while time stands still wait until it moves again.
    for (const name of ["setTimeout", "setInterval"]) {
        const real = win[name].bind(win);
        win[name] = (callback, delay, ...args) => {
            if (typeof callback !== "function") return real(callback, delay, ...args);
            const id = real(() => {
                if (paused) heldTimers.set(id, () => callback(...args));
                else callback(...args);
            }, delay);
            return id;
        };
    }

    for (const name of ["clearTimeout", "clearInterval"]) {
        const real = win[name].bind(win);
        win[name] = (id) => {
            heldTimers.delete(id);
            real(id);
        };
    }

    function releaseTimers() {
        const held = heldTimers;
        heldTimers = new Map();
        for (const callback of held.values()) {
            try {
                callback();
            } catch (error) {
                win.reportError?.(error) ?? console.error(error);
            }
        }
    }

    // A function, not a class, so `Date()` without `new` still returns a string.
    function Date(...args) {
        if (!new.target) return new RealDate(epoch + now()).toString();
        return Reflect.construct(RealDate, args.length ? args : [epoch + now()], new.target);
    }
    Object.setPrototypeOf(Date, RealDate);
    Date.prototype = RealDate.prototype;
    Date.now = () => Math.floor(epoch + now());
    win.Date = Date;

    return {
        now,
        get paused() {
            return paused;
        },
        pause() {
            if (paused) return;
            frozenAt = now();
            paused = true;
        },
        resume() {
            if (!paused) return;
            offset = realNow() - frozenAt;
            paused = false;
            releaseTimers();
            loop();
        },
        step(ms) {
            if (!paused) throw new Error("Pause the clock before stepping it.");
            frozenAt += ms;
            releaseTimers();
            runFrame(frozenAt);
        },
        redraw() {
            // Callbacks that already ran this instant are run again, so the frame can be redrawn
            // even when the app schedules its next frame only at the end of the current one.
            const due = callbacks.size ? callbacks : lastFrame;
            if (!due.size) return false;
            callbacks = due;
            runFrame(now());
            return true;
        },
        sleep(ms = 0) {
            return new Promise((resolve) => realTimeout(resolve, ms));
        },
    };
}
