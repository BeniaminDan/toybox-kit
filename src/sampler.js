import { brightness, rgbToHex } from "./colour.js";
import { averageColour } from "./tone.js";
import { clamp } from "./values.js";

// Reads the toy's canvas under a piece of the bar, shrunk down to a few pixels.
export function createSampler() {
    const small = document.createElement("canvas");
    small.width = 8;
    small.height = 4;
    const ctx = small.getContext("2d", { willReadFrequently: true });

    function read(canvas, rect) {
        if (!canvas?.width || !canvas.height) return null;
        const box = canvas.getBoundingClientRect();
        if (!box.width || !box.height) return null;

        const kx = canvas.width / box.width;
        const ky = canvas.height / box.height;
        const x = clamp((rect.left - box.left) * kx, 0, canvas.width - 1);
        const y = clamp((rect.top - box.top) * ky, 0, canvas.height - 1);
        const w = clamp(rect.width * kx, 1, canvas.width - x);
        const h = clamp(rect.height * ky, 1, canvas.height - y);
        try {
            ctx.clearRect(0, 0, 8, 4);
            ctx.drawImage(canvas, x, y, w, h, 0, 0, 8, 4);
            return averageColour(ctx.getImageData(0, 0, 8, 4).data);
        } catch {
            return null;
        }
    }

    return {
        brightness(canvas, rect) {
            const rgb = read(canvas, rect);
            return rgb && brightness(...rgb);
        },
        colourAt(canvas, x, y) {
            const rgb = read(canvas, { left: x - 2, top: y - 2, width: 4, height: 4 });
            return rgb && rgbToHex(...rgb);
        },
    };
}
