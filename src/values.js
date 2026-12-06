export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Avoids 0.30000000000000004 creeping into saved values.
const tidy = (n) => Math.round(n * 1000) / 1000;

// Snaps a number to the item's step, or to one of its detents.
export function snap(value, { min = 0, max = 100, step = 1, detents = 0 }) {
    const v = clamp(value, min, max);
    if (detents > 1) {
        const gap = (max - min) / (detents - 1);
        return tidy(min + Math.round((v - min) / gap) * gap);
    }
    return tidy(clamp(min + Math.round((v - min) / step) * step, min, max));
}
