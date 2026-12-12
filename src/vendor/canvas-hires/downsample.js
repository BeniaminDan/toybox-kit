/**
 * Averages each `factor` x `factor` block of pixels into one. Colours are
 * weighted by alpha, so transparent pixels don't darken the edges.
 *
 * @param {Uint8ClampedArray} source RGBA rows, `width` pixels wide.
 * @param {number} width
 * @param {number} rows A multiple of `factor`.
 * @param {number} factor
 * @param {Uint8ClampedArray} target Room for `rows / factor` rows of `width / factor` pixels.
 */
export function downsample(source, width, rows, factor, target) {
    const outWidth = width / factor;
    const samples = factor * factor;
    for (let oy = 0; oy < rows / factor; oy++) {
        for (let ox = 0; ox < outWidth; ox++) {
            let r = 0;
            let g = 0;
            let b = 0;
            let a = 0;
            for (let sy = 0; sy < factor; sy++) {
                let i = ((oy * factor + sy) * width + ox * factor) * 4;
                for (let sx = 0; sx < factor; sx++, i += 4) {
                    const alpha = source[i + 3];
                    r += source[i] * alpha;
                    g += source[i + 1] * alpha;
                    b += source[i + 2] * alpha;
                    a += alpha;
                }
            }
            const o = (oy * outWidth + ox) * 4;
            target[o] = a ? r / a : 0;
            target[o + 1] = a ? g / a : 0;
            target[o + 2] = a ? b / a : 0;
            target[o + 3] = a / samples;
        }
    }
}
