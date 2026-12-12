import { capture, el, escapeHtml } from "../dom.js";

const HOLD_FOR = 850; // ms

// For things that can't be undone, like Clear: stripes fill it while held.
export function hold(item, api) {
    const label = item.label ?? "Hold";
    const verb = item.label ? ` to ${item.label.toLowerCase()}` : "";
    const button = el("button", "pill hold", { type: "button", part: "hold", "aria-label": `Press and hold${verb}` });
    button.title = `Press and hold${verb}`;
    button.innerHTML = `<i class="fill"></i><span>${escapeHtml(label)}</span>`;
    const fill = button.firstChild;
    const duration = item.duration ?? HOLD_FOR;

    let started = 0;
    let frame = 0;

    function setFill(share) {
        fill.style.clipPath = `inset(0 ${((1 - share) * 100).toFixed(1)}% 0 0)`;
    }

    function relax(ms) {
        fill.style.transition = `clip-path ${ms}ms cubic-bezier(0.3, 1.2, 0.5, 1)`;
        setFill(0);
        button.classList.remove("full");
    }

    function step(now) {
        const progress = Math.min(1, (now - started) / duration);
        setFill(1 - (1 - progress) ** 2);
        if (progress >= 1) finish();
        else frame = requestAnimationFrame(step);
    }

    function start() {
        if (frame) return;
        fill.style.transition = "none";
        started = performance.now();
        api.busy(true);
        frame = requestAnimationFrame(step);
    }

    function cancel() {
        if (!frame) return;
        cancelAnimationFrame(frame);
        frame = 0;
        api.busy(false);
        relax(350);
    }

    function finish() {
        frame = 0;
        api.busy(false);
        api.fire();
        api.tick();
        button.classList.add("done", "full");
        setTimeout(() => {
            button.classList.remove("done");
            relax(420);
        }, 520);
    }

    button.addEventListener("pointerdown", (event) => {
        if (event.button > 0) return;
        capture(button, event);
        start();
    });
    button.addEventListener("pointerup", cancel);
    button.addEventListener("pointercancel", cancel);
    button.addEventListener("contextmenu", (event) => event.preventDefault());
    button.addEventListener("keydown", (event) => {
        if ((event.key === " " || event.key === "Enter") && !event.repeat) {
            event.preventDefault();
            start();
        }
    });
    button.addEventListener("keyup", (event) => {
        if (event.key === " " || event.key === "Enter") cancel();
    });
    api.onCleanup(() => cancelAnimationFrame(frame));

    return { el: button, show() {} };
}
