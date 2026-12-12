import { el } from "../dom.js";

// A few fixed colours, when a full picker is too much.
// Each is a hex string, or { value, label, paint } for something like a rainbow.
export function swatches(item, api) {
    const group = el("div", "swatches", { role: "group", "aria-label": item.label ?? item.id, part: "swatches" });
    const buttons = (item.colours ?? []).map((entry) => {
        const { value, label, paint } = typeof entry === "string" ? { value: entry } : entry;
        const button = el("button", "swatch", { type: "button", "aria-label": label ?? `Colour ${value}` });
        if (label) button.title = label;
        button.style.setProperty("--c", paint ?? value);
        button.addEventListener("click", () => {
            api.set(value);
            api.tick();
        });
        group.append(button);
        return { value, button };
    });
    return {
        el: group,
        show(value) {
            for (const b of buttons) b.button.setAttribute("aria-pressed", String(b.value === value));
        },
    };
}
