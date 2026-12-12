import { el, escapeHtml } from "./dom.js";

// The line that tells a first-time player what to do. **Bold** marks the verb.
export function hintHtml(name, text) {
    if (!text) return "";
    const eyebrow = name ? `<span class="eyebrow">// ${escapeHtml(name.toLowerCase())}</span>` : "";
    return eyebrow + escapeHtml(text).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
}

export function makeHint(name, text, gone) {
    const hint = el("p", "hint", { part: "hint" });
    hint.innerHTML = hintHtml(name, text);
    hint.classList.toggle("gone", !text || gone);
    return hint;
}
