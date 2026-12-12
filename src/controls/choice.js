import { el, escapeHtml } from "../dom.js";
import { icon } from "../icons.js";

// Pick one of a few modes. A thumb slides behind the chosen one.
export function choice(item, api) {
    const group = el("div", "modes", { role: "group", "aria-label": item.label ?? item.id, part: "choice" });
    const thumb = el("span", "thumb", { part: "thumb" });
    group.append(thumb);

    const buttons = (item.options ?? []).map((option) => {
        const value = option.value ?? option;
        const button = el("button", "pill", { type: "button", part: "choice-option" });
        button.innerHTML = (option.icon ? icon(option.icon) : "") + `<span>${escapeHtml(option.label ?? option)}</span>`;
        button.addEventListener("click", () => {
            api.set(value);
            api.tick();
        });
        group.append(button);
        return { value, button };
    });

    let current;
    let placed = false;

    function placeThumb(animate) {
        const chosen = buttons.find((b) => b.value === current)?.button;
        if (!chosen) {
            thumb.style.opacity = "0";
            return;
        }
        if (!chosen.offsetWidth) return; // hidden for now; measured again on resize

        const jump = !animate || !placed;
        if (jump) thumb.style.transition = "none";
        Object.assign(thumb.style, {
            opacity: "1",
            left: `${chosen.offsetLeft}px`,
            top: `${chosen.offsetTop}px`,
            width: `${chosen.offsetWidth}px`,
            height: `${chosen.offsetHeight}px`,
        });
        if (jump) {
            void thumb.offsetWidth;
            thumb.style.transition = "";
        }
        placed = true;
    }

    const observer = new ResizeObserver(() => placeThumb(false));
    observer.observe(group);
    api.onCleanup(() => observer.disconnect());

    return {
        el: group,
        show(value) {
            current = value;
            for (const b of buttons) b.button.setAttribute("aria-pressed", String(b.value === value));
            placeThumb(true);
        },
    };
}
