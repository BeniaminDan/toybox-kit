import { el, escapeHtml, replay } from "../dom.js";
import { maxOf, minOf } from "../state.js";
import { clamp } from "../values.js";

const REPEAT_AFTER = 380; // ms held before + keeps counting
const REPEAT_EVERY = 85;

// Small whole numbers. The digits roll, and holding a button keeps counting.
export function stepper(item, api) {
    const min = minOf(item);
    const max = maxOf(item);
    const label = item.label ?? item.id;

    const wrap = el("div", "stepper", { part: "stepper" });
    wrap.innerHTML = `<span class="label">${escapeHtml(label)}</span>
        <button type="button" aria-label="Fewer ${escapeHtml(label)}">−</button>
        <span class="digits" aria-live="polite"></span>
        <button type="button" aria-label="More ${escapeHtml(label)}">+</button>`;
    const [fewer, more] = wrap.querySelectorAll("button");
    const digits = wrap.querySelector(".digits");

    let shown;
    let holdTimer = 0;
    let repeatTimer = 0;

    function bump(direction) {
        const next = clamp(api.get() + direction * (item.step ?? 1), min, max);
        if (next === api.get()) {
            replay(wrap, "bump"); // a little shake at the limit
            return;
        }
        api.set(next);
        api.tick();
    }

    function stopRepeating() {
        clearTimeout(holdTimer);
        clearInterval(repeatTimer);
    }

    for (const [button, direction] of [[fewer, -1], [more, 1]]) {
        button.addEventListener("pointerdown", (event) => {
            if (event.button > 0) return;
            event.preventDefault();
            bump(direction);
            holdTimer = setTimeout(() => {
                repeatTimer = setInterval(() => bump(direction), REPEAT_EVERY);
            }, REPEAT_AFTER);
        });
        for (const type of ["pointerup", "pointerleave", "pointercancel"]) button.addEventListener(type, stopRepeating);
        // Keyboard presses arrive as clicks with no pointer behind them.
        button.addEventListener("click", (event) => {
            if (event.detail === 0) bump(direction);
        });
    }
    api.onCleanup(stopRepeating);

    function roll(value) {
        const direction = value > shown ? 1 : -1;
        for (const old of [...digits.children]) {
            old.style.transform = `translateY(${-direction * 100}%)`;
            old.style.opacity = "0";
            setTimeout(() => old.remove(), 340);
        }
        const next = document.createElement("span");
        next.textContent = value;
        next.style.transform = `translateY(${direction * 100}%)`;
        next.style.opacity = "0";
        digits.append(next);
        void next.offsetWidth;
        next.style.transform = "";
        next.style.opacity = "1";
    }

    return {
        el: wrap,
        show(value) {
            if (shown === undefined) digits.innerHTML = `<span>${value}</span>`;
            else if (value !== shown) roll(value);
            shown = value;
        },
    };
}
