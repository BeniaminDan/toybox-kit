import { createToybar } from "../src/index.js";

// A tiny pond to show the bar on. Day and night show both versions of the bar.
const SCENES = {
    night: { top: "#0b2236", bottom: "#04101b" },
    day: { top: "#f6ecd8", bottom: "#e7d3ac" },
};

const stage = document.getElementById("stage");
const canvas = document.getElementById("pond");
const ctx = canvas.getContext("2d");
const ratio = Math.min(2, devicePixelRatio || 1);

let width = 0;
let height = 0;
let rings = [];
let rain = 0;

const bar = createToybar(stage, {
    name: "Pond",
    hint: "Tap to **drop a pebble**",
    help: ["Tap the water to drop a pebble.", "Change the layout from the Look menu."],
    backdrop: canvas,
    remember: true,
    readAddress: true,
    system: ["home", "capture", "sound", "help", "fullscreen", "share"],
    items: [
        { type: "choice", id: "scene", label: "Scene", value: "night", options: [{ value: "night", label: "Night" }, { value: "day", label: "Day" }] },
        { type: "sep" },
        { type: "colour", id: "ink", label: "Ripples", value: "#c8e6ff" },
        { type: "knob", id: "wave", label: "Wave", value: 60, min: 20, max: 100 },
        { type: "stepper", id: "drops", label: "Rain", value: 2, min: 0, max: 12 },
        { type: "sep" },
        { type: "menu", icon: "more", label: "Look", items: [
            { type: "choice", id: "layout", label: "Layout", value: "frame", remember: false, options: ["frame", "pills", "tuck", "edge", "mono"] },
            { type: "toggle", id: "stripes", label: "Stripes", value: true, remember: false },
        ] },
        { type: "hold", id: "clear", label: "Clear" },
    ],
});

// The Look menu restyles the bar itself; a link like ?layout=pills works too.
bar.update({ style: bar.get("layout"), stripes: bar.get("stripes") });
bar.on("layout", (style) => bar.update({ style }));
bar.on("stripes", (stripes) => bar.update({ stripes }));
bar.on("clear", () => (rings = []));

function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function drop(x, y, strength) {
    rings.push({ x, y, r: 0, alpha: strength });
}

function frame(dt) {
    const { scene, ink, wave, drops } = bar.state();
    const colours = SCENES[scene];
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, colours.top);
    sky.addColorStop(1, colours.bottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    rain += dt * drops;
    while (rain > 1) {
        rain--;
        drop(Math.random() * width, Math.random() * height, 0.5);
    }

    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    rings = rings.filter((ring) => {
        ring.r += dt * (40 + wave * 1.2);
        ring.alpha -= dt * 0.35 * (100 / (wave + 20));
        for (let k = 0; k < 3; k++) {
            const r = ring.r - k * 9;
            if (r <= 0) continue;
            ctx.globalAlpha = Math.max(0, ring.alpha - k * 0.12);
            ctx.beginPath();
            ctx.ellipse(ring.x, ring.y, r, r * 0.45, 0, 0, Math.PI * 2);
            ctx.stroke();
        }
        return ring.alpha > 0;
    });
    ctx.globalAlpha = 1;
}

canvas.addEventListener("pointerdown", (event) => drop(event.clientX, event.clientY, 0.9));
new ResizeObserver(resize).observe(stage);

let last = performance.now();
requestAnimationFrame(function loop(now) {
    frame(Math.min(0.05, (now - last) / 1000));
    last = now;
    requestAnimationFrame(loop);
});
