import { el, replay } from "../dom.js";

// Live text the toy updates, like a score. Variants: text, tag.
export function readout(item) {
    const node = el("span", item.variant === "tag" ? "readout tag" : "readout", { "aria-live": "polite", part: "readout" });
    let first = true;
    return {
        el: node,
        show(value) {
            node.textContent = item.format ? item.format(value) : value;
            if (!first) replay(node, "ping");
            first = false;
        },
    };
}
