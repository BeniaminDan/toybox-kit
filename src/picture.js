import { install } from "./vendor/canvas-hires/index.js";

// canvas-hires has to see the toy's canvas being made, so it installs as soon as the
// kit loads. A toy that makes its canvas before importing the kit gets screen-size pictures.
const hires = typeof window === "undefined" ? null : install();

const LONG_SIDE = 7680;
const MOST = 16; // past this a small canvas only gets blurrier, not sharper

// About 8K on the long side, whatever the screen.
export function pictureScale(width, height) {
    return Math.min(MOST, Math.max(1, Math.round(LONG_SIDE / Math.max(width, height, 1))));
}

export function fileName(toy, width, height) {
    const slug = String(toy || "toy").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "toy";
    return `${slug}-${width}x${height}.png`;
}

function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Draws the scene again at a large size and saves it as a PNG.
export async function savePicture(canvas, toy, options = {}) {
    if (!hires) throw new Error("Pictures need a browser.");
    const target = canvas instanceof HTMLCanvasElement ? canvas : hires.findCanvas();
    if (!target) throw new Error("There is no canvas to take a picture of.");
    const scale = options.scale ?? pictureScale(target.width, target.height);
    const result = await hires.capture(target, { ...options, scale });
    if (options.save !== false) download(result.blob, fileName(toy, result.width, result.height));
    return result;
}
