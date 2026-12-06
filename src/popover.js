import { clamp } from "./values.js";

const GAP = 10;
const MARGIN = 8;

// Where a floating box goes next to its button, kept inside the toy.
export function popoverSpot(anchor, box, host, side) {
    let left = anchor.left - host.left + anchor.width / 2 - box.width / 2;
    let top = side === "top" ? anchor.bottom - host.top + GAP : anchor.top - host.top - box.height - GAP;

    if (side === "left" || side === "right") {
        top = anchor.top - host.top + anchor.height / 2 - box.height / 2;
        left = side === "left" ? anchor.right - host.left + GAP : anchor.left - host.left - box.width - GAP;
    }

    return {
        left: clamp(left, MARGIN, host.width - box.width - MARGIN),
        top: clamp(top, MARGIN, host.height - box.height - MARGIN),
    };
}
