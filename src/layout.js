const FIT_SLACK = 8; // px; the striped shadow makes the bar look a little bigger than it is
const EDGE_ROOM = 20; // px the bar keeps clear of the toy's edges

// Whether the bar's controls no longer fit in one row (or column) inside the toy.
export function overflows(bar, host, { position, style }) {
    const vertical = position === "left" || position === "right";
    const spansSide = style === "edge";
    if (vertical) return bar.scrollHeight > bar.clientHeight + FIT_SLACK || (!spansSide && bar.scrollHeight > host.height - EDGE_ROOM);
    return bar.scrollWidth > bar.clientWidth + FIT_SLACK || (!spansSide && bar.scrollWidth > host.width - EDGE_ROOM);
}
