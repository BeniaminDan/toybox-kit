import { el, escapeHtml } from "../dom.js";

// On or off. Variants: switch, chip (quieter, with a dot).
export function toggle(item, api) {
    const chip = item.variant === "chip";
    const button = el("button", chip ? "pill chip" : "switch", { type: "button", part: "toggle" });
    button.innerHTML = `<i class="${chip ? "dot" : "knob"}"></i><span>${escapeHtml(item.label)}</span>`;
    button.addEventListener("click", () => {
        api.set(!api.get());
        api.tick();
    });
    return { el: button, show: (value) => button.setAttribute("aria-pressed", String(Boolean(value))) };
}
