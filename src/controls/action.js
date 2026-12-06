import { el, escapeHtml } from "../dom.js";
import { icon } from "../icons.js";

// A one-off button such as Undo or Reset. Variants: outline, ghost, solid.
export function action(item, api) {
    const button = el("button", `pill action-${item.variant ?? "outline"}`, { type: "button", part: "action" });
    button.innerHTML = (item.icon ? icon(item.icon) : "") + `<span>${escapeHtml(item.label)}</span>`;
    button.addEventListener("click", () => api.fire());
    return { el: button, show() {} };
}
