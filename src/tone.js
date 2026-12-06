import { brightness, hexToRgb } from "./colour.js";

const INK = "#030712";
const PAPER = "#fff";

// Two thresholds, so a piece over a mid-grey scene doesn't flicker between versions.
export function isLightScene(wasLight, value) {
    return wasLight ? value > 0.45 : value > 0.6;
}

// A highlight colour too close to the panel would vanish, so swap it for ink or paper there.
export function accentFixes(accent) {
    if (!accent) return {};
    const b = brightness(...hexToRgb(accent));
    return {
        "--tb-accent-light": b > 0.72 ? INK : null,
        "--tb-accent-ink-light": b > 0.72 ? PAPER : null,
        "--tb-accent-dark": b < 0.3 ? PAPER : null,
        "--tb-accent-ink-dark": b < 0.3 ? INK : null,
    };
}

// Average of RGBA bytes, skipping see-through pixels.
export function averageColour(bytes) {
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    for (let i = 0; i < bytes.length; i += 4) {
        if (bytes[i + 3] < 8) continue;
        r += bytes[i];
        g += bytes[i + 1];
        b += bytes[i + 2];
        n++;
    }
    return n ? [r / n, g / n, b / n] : null;
}
