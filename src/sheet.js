import { el, escapeHtml } from "./dom.js";
import { icon } from "./icons.js";

export const isButton = (item) => item.type === "action" || item.type === "hold";

// Phones get one button that opens this sheet with every control. `build` leaves buttons
// out of the sheet's rows, so they are added together in one row at the end.
export function makeSheet(name, items, buttons, build, onClose) {
    const sheet = el("div", "sheet panel", { role: "dialog", "aria-label": `${name || "Toy"} controls` });
    sheet.innerHTML = `<div class="sheet-head">
        <div><span class="eyebrow">// controls</span><b>${escapeHtml(name || "Toy")}</b></div>
        <button class="icon-button" type="button" aria-label="Close">${icon("close")}</button>
    </div><div class="sheet-body"></div>`;
    const body = sheet.querySelector(".sheet-body");
    build(items, body, "sheet");
    if (buttons.length) {
        const group = el("div", "buttons");
        build(buttons, group, "bar");
        body.append(group);
    }
    sheet.querySelector(".sheet-head button").addEventListener("click", onClose);
    return sheet;
}
