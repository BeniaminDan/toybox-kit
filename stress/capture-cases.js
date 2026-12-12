import { LAYER_LINE_X, LINE_X, lineIsSharp, pixelsOf, scene2d, sceneGl } from "./scenes.js";

const SCALE = 4;

async function sharpCapture({ hires, check, note }, canvas, options = {}) {
    const result = await hires.capture(canvas, { scale: SCALE, supersample: 1, ...options });
    const image = await pixelsOf(result.blob);
    check(image.width === canvas.width * (options.scale ?? SCALE), `Picture is ${image.width} wide, expected ${canvas.width * (options.scale ?? SCALE)}.`);
    if (result.warnings.length) note(`Warnings: ${result.warnings.join(" | ")}`);
    return { result, image };
}

function snapshot(canvas) {
    const copy = new OffscreenCanvas(canvas.width, canvas.height);
    copy.getContext("2d").drawImage(canvas, 0, 0);
    return copy.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
}

export const captureCases = [
    {
        name: "Canvas 2D comes out sharp",
        async run(t) {
            const { canvas, stop } = scene2d(t.host());
            await t.realWait(100);
            const { image, result } = await sharpCapture(t, canvas);
            const line = lineIsSharp(image, LINE_X, SCALE);
            t.check(line.sharp, `The line is soft: ${JSON.stringify(line)}`);
            t.check(!result.warnings.length, "A plain 2D scene gave warnings.");
            stop();
        },
    },
    {
        name: "Canvas 2D at devicePixelRatio 2",
        async run(t) {
            const { canvas, stop } = scene2d(t.host(), { ratio: 2 });
            await t.realWait(100);
            const { image } = await sharpCapture(t, canvas);
            const line = lineIsSharp(image, LINE_X * 2, SCALE);
            t.check(image.width === 320 * 2 * SCALE, `Width ${image.width}`);
            t.check(image.at(Math.floor((LINE_X * 2 + 1) * SCALE), Math.floor(image.height / 2)) > 235, `The 2-pixel line is missing: ${JSON.stringify(line)}`);
            stop();
        },
    },
    {
        name: "WebGL comes out sharp",
        async run(t) {
            const { canvas, stop } = sceneGl(t.host());
            await t.realWait(100);
            const { image } = await sharpCapture(t, canvas);
            const line = lineIsSharp(image, LINE_X, SCALE);
            t.check(line.sharp, `The line is soft or missing: ${JSON.stringify(line)}`);
            stop();
        },
    },
    {
        name: "WebGL 2 without preserveDrawingBuffer",
        async run(t) {
            const { canvas, stop } = sceneGl(t.host(), { version: "webgl2" });
            await t.realWait(100);
            const { image } = await sharpCapture(t, canvas);
            const line = lineIsSharp(image, LINE_X, SCALE);
            t.check(line.sharp, `The line is soft or missing: ${JSON.stringify(line)}`);
            stop();
        },
    },
    {
        name: "A helper canvas redrawn every frame",
        async run(t) {
            const { canvas, stop } = scene2d(t.host(), { layer: true });
            await t.realWait(100);
            const { image } = await sharpCapture(t, canvas);
            const line = lineIsSharp(image, LAYER_LINE_X, SCALE);
            t.check(line.sharp, `The helper canvas's line is soft: ${JSON.stringify(line)}`);
            stop();
        },
    },
    {
        name: "A helper canvas painted once",
        async run(t) {
            const { canvas, stop } = scene2d(t.host(), { layerOnce: true });
            await t.realWait(100);
            const { image, result } = await sharpCapture(t, canvas);
            const line = lineIsSharp(image, LAYER_LINE_X, SCALE);
            t.check(image.at(Math.floor(LAYER_LINE_X * SCALE + SCALE / 2), 10) > 200, `The once-painted layer vanished: ${JSON.stringify(line)}`);
            if (!line.sharp) t.check(result.warnings.length > 0, `The layer came out soft and nothing said so: ${JSON.stringify(line)}`);
            stop();
        },
    },
    {
        name: "An app animated with setTimeout, not requestAnimationFrame",
        async run(t) {
            const node = t.host();
            const canvas = document.createElement("canvas");
            canvas.width = 320;
            canvas.height = 180;
            node.append(canvas);
            const ctx = canvas.getContext("2d");
            let running = true;
            const draw = () => {
                if (!running) return;
                ctx.fillStyle = "#000";
                ctx.fillRect(0, 0, 320, 180);
                ctx.fillStyle = "#fff";
                ctx.fillRect(LINE_X, 0, 1, 180);
                setTimeout(draw, 16);
            };
            draw();
            await t.realWait(100);
            const { result } = await sharpCapture(t, canvas);
            t.check(result.warnings.length > 0, "A picture that is only enlarged came with no warning.");
            running = false;
        },
    },
    {
        name: "The app resizes its canvas on every resize event",
        async run(t) {
            const node = t.host();
            const canvas = document.createElement("canvas");
            node.append(canvas);
            const ctx = canvas.getContext("2d");
            const fit = () => {
                canvas.width = 320;
                canvas.height = 180;
            };
            fit();
            addEventListener("resize", fit);
            let running = true;
            const draw = () => {
                if (!running) return;
                ctx.fillStyle = "#000";
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = "#fff";
                ctx.fillRect(LINE_X, 0, 1, canvas.height);
                requestAnimationFrame(draw);
            };
            draw();
            await t.realWait(100);
            const { image } = await sharpCapture(t, canvas);
            const line = lineIsSharp(image, LINE_X, SCALE);
            t.check(line.sharp, `Soft after the app resized itself: ${JSON.stringify(line)}`);
            t.check(canvas.width === 320 && canvas.height === 180, `The canvas is ${canvas.width}x${canvas.height} afterwards.`);
            removeEventListener("resize", fit);
            running = false;
        },
    },
    {
        name: "The page looks the same before and after",
        async run(t) {
            const { canvas, stop } = scene2d(t.host());
            canvas.style.width = "50%";
            await t.realWait(100);
            const style = canvas.style.cssText;
            const before = snapshot(canvas);
            await t.hires.capture(canvas, { scale: 3 });
            await t.realWait(50);
            const after = snapshot(canvas);
            let changed = 0;
            for (let i = 0; i < before.length; i += 4) if (before[i] !== after[i]) changed++;
            t.check(changed === 0, `${changed} pixels differ after the capture.`);
            t.check(canvas.style.cssText === style, `Style changed: "${style}" became "${canvas.style.cssText}"`);
            stop();
        },
    },
    {
        name: "Two captures at once",
        async run(t) {
            const { canvas, stop } = scene2d(t.host());
            await t.realWait(50);
            const first = t.hires.capture(canvas, { scale: 2 });
            const second = t.hires.capture(canvas, { scale: 2 }).then(
                () => "resolved",
                (e) => e.message,
            );
            await first;
            t.note(`Second capture: ${await second}`);
            const again = await t.hires.capture(canvas, { scale: 2 });
            t.check(again.width === 640, "A capture after the clash failed.");
            stop();
        },
    },
    {
        name: "Abort halfway, then capture again",
        async run(t) {
            const { canvas, stop } = scene2d(t.host(), { width: 640, height: 360 });
            await t.realWait(50);
            const before = snapshot(canvas);
            const abort = new AbortController();
            let aborted = false;
            try {
                await t.hires.capture(canvas, {
                    scale: 8,
                    tileSize: 512,
                    signal: abort.signal,
                    onProgress: (share) => share > 0.3 && abort.abort(),
                });
            } catch (error) {
                aborted = error.name === "AbortError" || /abort/i.test(error.message);
            }
            t.check(aborted, "Aborting didn't stop the capture.");
            await t.realWait(50);
            const after = snapshot(canvas);
            let changed = 0;
            for (let i = 0; i < before.length; i += 4) if (before[i] !== after[i]) changed++;
            t.check(changed === 0, `${changed} pixels differ after the abort.`);
            const again = await t.hires.capture(canvas, { scale: 2 });
            t.check(again.width === 1280, "The next capture failed.");
            stop();
        },
    },
    {
        name: "A canvas with no size",
        async run(t) {
            const node = t.host();
            const canvas = document.createElement("canvas");
            canvas.width = 0;
            canvas.height = 0;
            node.append(canvas);
            const ctx = canvas.getContext("2d");
            const stop = (() => {
                let on = true;
                const f = () => on && (ctx.fillRect(0, 0, 1, 1), requestAnimationFrame(f));
                f();
                return () => (on = false);
            })();
            await t.realWait(50);
            const outcome = await t.timeout(t.hires.capture(canvas, { scale: 4 }), 5000, "Capturing a 0x0 canvas").then(
                (r) => `resolved ${r.width}x${r.height}`,
                (e) => `rejected: ${e.message}`,
            );
            t.note(outcome);
            t.check(!t.hires.clock.paused, "The clock stayed paused, so the whole page froze.");
            const { canvas: other, stop: stopOther } = scene2d(node);
            await t.realWait(50);
            const next = await t.timeout(t.hires.capture(other, { scale: 2 }), 5000, "The next capture").catch((e) => e);
            t.check(!(next instanceof Error), `After the 0x0 canvas, captures are broken: ${next?.message}`);
            stop();
            stopOther();
        },
    },
    {
        name: "A canvas nobody drew on",
        async run(t) {
            const canvas = document.createElement("canvas");
            t.host().append(canvas);
            const outcome = await t.hires.capture(canvas, { scale: 2 }).then(
                (r) => `resolved ${r.width}x${r.height}, warnings: ${r.warnings.join(" | ")}`,
                (e) => `rejected: ${e.message}`,
            );
            t.note(outcome);
        },
    },
    {
        name: "Date() called as a function",
        async run({ check }) {
            let text = "";
            try {
                text = Date();
            } catch (error) {
                check(false, `Date() throws after canvas-hires installs: ${error.message}`);
            }
            check(typeof text === "string" && text.length > 10, `Date() returned ${JSON.stringify(text)}`);
            check(new Date(2020, 0, 1).getFullYear() === 2020, "new Date(2020, 0, 1) is wrong.");
            check(Date.UTC(2020, 0, 1) === 1577836800000, "Date.UTC is broken.");
            check(Date.parse("2020-01-01T00:00:00Z") === 1577836800000, "Date.parse is broken.");
            check(new Date() instanceof Date && Object.prototype.toString.call(new Date()) === "[object Date]", "new Date() isn't a Date.");
        },
    },
    {
        name: "An animation the app stopped stays stopped",
        async run(t) {
            const node = t.host();
            const canvas = document.createElement("canvas");
            canvas.width = 320;
            canvas.height = 180;
            node.append(canvas);
            const ctx = canvas.getContext("2d");
            let afterStop = 0;
            let stopped = false;
            let id = 0;
            const draw = () => {
                if (stopped) afterStop++;
                ctx.fillStyle = "#123";
                ctx.fillRect(0, 0, 320, 180);
                id = requestAnimationFrame(draw);
            };
            id = requestAnimationFrame(draw);
            await t.realWait(100);
            cancelAnimationFrame(id);
            stopped = true;
            await t.realWait(50);
            await t.hires.capture(canvas, { scale: 2 });
            await t.realWait(100);
            t.check(afterStop === 0, `The app's stopped loop ran ${afterStop} more times and restarted itself.`);
            cancelAnimationFrame(id);
            stopped = true;
        },
    },
    {
        name: "Timers set during a capture still fire",
        async run(t) {
            const { canvas, stop } = scene2d(t.host(), { width: 640, height: 360 });
            await t.realWait(50);
            let fired = 0;
            let interval = 0;
            await t.hires.capture(canvas, {
                scale: 6,
                onProgress: () => {
                    if (!interval) interval = setInterval(() => fired++, 5);
                    setTimeout(() => fired++, 0);
                },
            });
            await t.realWait(100);
            clearInterval(interval);
            t.check(fired > 2, `Only ${fired} timer callbacks ran after the capture.`);
            stop();
        },
    },
    {
        name: "Frames for a video step time exactly",
        async run(t) {
            const node = t.host();
            const canvas = document.createElement("canvas");
            canvas.width = 64;
            canvas.height = 64;
            node.append(canvas);
            const ctx = canvas.getContext("2d");
            const seen = [];
            let on = true;
            const draw = (time) => {
                if (!on) return;
                seen.push(time);
                ctx.fillStyle = `hsl(${time % 360},50%,50%)`;
                ctx.fillRect(0, 0, 64, 64);
                requestAnimationFrame(draw);
            };
            requestAnimationFrame(draw);
            await t.realWait(50);
            const times = [];
            for await (const frame of t.hires.frames(canvas, { fps: 30, frames: 6, scale: 1 })) times.push(frame.time);
            const steps = times.slice(1).map((time, i) => time - times[i]);
            t.check(
                steps.every((s) => Math.abs(s - 1000 / 30) < 0.001),
                `Steps between frames: ${steps.map((s) => s.toFixed(3)).join(", ")}`,
            );
            on = false;
        },
    },
    {
        name: "A big picture: 640x360 at 24x",
        async run(t) {
            const { canvas, stop } = scene2d(t.host(), { width: 640, height: 360 });
            await t.realWait(50);
            const started = Object.getPrototypeOf(Date).now();
            const result = await t.hires.capture(canvas, { scale: 24 });
            t.check(result.width === 15360 && result.height === 8640, `Size ${result.width}x${result.height}`);
            t.note(`${(result.blob.size / 1e6).toFixed(1)} MB in ${Object.getPrototypeOf(Date).now() - started} ms`);
            stop();
        },
    },
    {
        name: "Bar: Save picture with a backdrop that isn't a canvas",
        async run(t) {
            const node = t.host();
            const bar = t.createToybar(node, { backdrop: node, system: ["capture"] });
            const outcome = await bar.capture({ save: false }).then(
                () => "resolved",
                (e) => `rejected: ${e.message}`,
            );
            t.note(outcome);
            t.errors.length = 0;
            t.check(!t.hires.clock.paused, "The clock is stuck.");
            bar.destroy();
        },
    },
    {
        name: "Bar: pressing Save picture five times",
        async run(t) {
            const node = t.host();
            const { canvas, stop } = scene2d(node);
            const bar = t.createToybar(node, { name: "Spam", backdrop: canvas, system: ["capture"] });
            const downloads = [];
            const click = HTMLAnchorElement.prototype.click;
            HTMLAnchorElement.prototype.click = function () {
                if (this.download) downloads.push(this.download);
                else click.call(this);
            };
            await t.realWait(50);
            const saved = new Promise((resolve) => bar.on("capture", resolve));
            const button = bar.element.shadowRoot.querySelector('[data-system="capture"]');
            for (let i = 0; i < 5; i++) button.click();
            await t.timeout(saved, 30000, "Saving one picture");
            await t.realWait(500);
            HTMLAnchorElement.prototype.click = click;
            t.check(downloads.length === 1, `${downloads.length} files were saved.`);
            t.note(downloads.join(", "));
            bar.destroy();
            stop();
        },
    },
    {
        name: "Bar: destroyed while a picture is saving",
        async run(t) {
            const node = t.host();
            const { canvas, stop } = scene2d(node, { width: 640, height: 360 });
            const bar = t.createToybar(node, { backdrop: canvas, system: ["capture"] });
            await t.realWait(50);
            const saving = bar.capture({ save: false, scale: 8, tileSize: 512 });
            await t.realWait(10);
            bar.destroy();
            const outcome = await saving.then(
                (r) => `resolved ${r.width}x${r.height}`,
                (e) => `rejected: ${e.message}`,
            );
            t.note(outcome);
            stop();
        },
    },
    {
        name: "Bar: picture of a tiny canvas",
        async run(t) {
            const node = t.host();
            const { canvas, stop } = scene2d(node, { width: 3, height: 2 });
            const bar = t.createToybar(node, { backdrop: canvas, system: ["capture"] });
            await t.realWait(50);
            const result = await t.timeout(bar.capture({ save: false }), 20000, "A 3x2 picture");
            t.note(`${result.width}x${result.height}`);
            t.check(result.width <= 48, `A 3x2 canvas became ${result.width} wide.`);
            bar.destroy();
            stop();
        },
    },
    {
        name: "The canvas is taken off the page mid-capture",
        async run(t) {
            const node = t.host();
            const { canvas, stop } = scene2d(node, { width: 640, height: 360 });
            await t.realWait(50);
            const saving = t.hires.capture(canvas, { scale: 6, tileSize: 512, onProgress: (share) => share > 0.2 && canvas.remove() });
            const outcome = await t.timeout(saving, 20000, "Capturing a removed canvas").then(
                (r) => `resolved ${r.width}x${r.height}`,
                (e) => `rejected: ${e.message}`,
            );
            t.note(outcome);
            node.append(canvas);
            const again = await t.hires.capture(canvas, { scale: 2 }).catch((e) => e);
            t.check(!(again instanceof Error), `Next capture failed: ${again?.message}`);
            stop();
        },
    },
    {
        name: "WebGL context lost mid-capture",
        async run(t) {
            const { canvas, stop } = sceneGl(t.host(), { width: 640, height: 360 });
            await t.realWait(50);
            const lose = canvas.getContext("webgl").getExtension("WEBGL_lose_context");
            const outcome = await t.timeout(
                t.hires.capture(canvas, { scale: 6, tileSize: 512, onProgress: (share) => share > 0.2 && lose?.loseContext() }),
                20000,
                "Capturing a lost context",
            ).then(
                (r) => `resolved ${r.width}x${r.height}, warnings: ${r.warnings.join(" | ") || "none"}`,
                (e) => `rejected: ${e.message}`,
            );
            t.check(outcome.startsWith("rejected"), `A broken picture was handed back as if it were fine: ${outcome}`);
            t.note(outcome);
            t.errors.length = 0;
            stop();
        },
    },
    {
        name: "Bar: update() and set() while a picture is saving",
        async run(t) {
            const node = t.host();
            const { canvas, stop } = scene2d(node, { width: 640, height: 360 });
            const bar = t.createToybar(node, { backdrop: canvas, system: ["capture"], items: [{ type: "knob", id: "k" }] });
            await t.realWait(50);
            const saving = bar.capture({ save: false, scale: 6, tileSize: 512 });
            for (let i = 0; i < 20; i++) {
                bar.update({ style: i % 2 ? "pills" : "frame" });
                bar.set("k", i);
            }
            const result = await saving;
            t.check(result.width === 3840, `Size ${result.width}`);
            t.check(bar.get("k") === 19, `Knob is ${bar.get("k")}`);
            bar.destroy();
            stop();
        },
    },
];
