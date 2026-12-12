import { el, escapeHtml } from "./dom.js";
import { keyHints } from "./keyboard.js";

// The "How to play" card: the toy's own lines, then its keys.
export function helpCard(config, items, onClose) {
    const lines = config.help.map((line) => `<li>${escapeHtml(line)}</li>`);
    const keys = keyHints(items, config.system).map(
        ({ keys, range, text }) => `<li>${keys.map((k) => `<kbd>${escapeHtml(k)}</kbd>`).join(range ? "–" : " / ")} ${escapeHtml(text)}</li>`,
    );
    const holds = items.filter((item) => item.type === "hold").map((item) => `<li>Press and hold <b>${escapeHtml(item.label ?? "Hold")}</b></li>`);
    const eyebrow = config.name ? `<p class="eyebrow">// ${escapeHtml(config.name.toLowerCase())}</p>` : "";

    const cover = el("div", "cover");
    cover.innerHTML = `<div class="card panel" role="dialog" aria-label="How to play">
        ${eyebrow}<h3>How to <b>play</b></h3>
        <ul>${[...lines, ...holds, ...keys].join("")}</ul>
        <button class="pattern-button solid close" type="button">Got it</button>
    </div>`;
    cover.addEventListener("click", (event) => {
        if (event.target === cover || event.target.closest(".close")) onClose();
    });
    return cover;
}
