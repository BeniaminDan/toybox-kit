/**
 * Keeps the whole picture in memory as `ImageData`. Handy for small sizes or
 * for passing frames on to your own encoder.
 *
 * @returns {import("../capture.js").Sink<{ pixels: ImageData }>}
 */
export function pixelsSink() {
    let pixels;
    let row = 0;
    return {
        start({ width, height }) {
            pixels = new ImageData(width, height);
            row = 0;
        },
        write(rows, count) {
            pixels.data.set(rows.subarray(0, count * pixels.width * 4), row * pixels.width * 4);
            row += count;
        },
        finish() {
            return { pixels };
        },
    };
}
