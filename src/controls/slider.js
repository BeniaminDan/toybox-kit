import { capture, el, escapeHtml } from "../dom.js";
import { maxOf, minOf } from "../state.js";
import { clamp, snap } from "../values.js";

const HEIGHT = 20;
const MIDDLE = HEIGHT / 2;

// The filled part of a squiggle slider: wavier the higher the value, flat at both ends.
export function squigglePath(x, share) {
    const amplitude = 0.8 + share * 4.4;
    let d = `M0 ${MIDDLE}`;
    for (let px = 1.5; px <= x; px += 1.5) {
        const ease = Math.min(1, (x - px) / 10, px / 6);
        d += ` L${px.toFixed(1)} ${(MIDDLE + Math.sin(px * 0.42) * amplitude * ease).toFixed(2)}`;
    }
    return d;
}

// A smooth amount. Variants: line, squiggle.
export function slider(item, api) {
    const min = minOf(item);
    const max = maxOf(item);
    const step = item.step ?? 1;
    const label = item.label ?? item.id;
    const format = (v) => (item.format ? item.format(v) : v);

    const wrap = el("div", "slider", { part: "slider" });
    wrap.innerHTML = `<span class="label">${escapeHtml(label)}</span>
        <div class="track" role="slider" tabindex="0" aria-label="${escapeHtml(label)}" aria-valuemin="${min}" aria-valuemax="${max}">
            <svg aria-hidden="true"><path class="track-line"/><path class="track-fill"/></svg>
            <i class="slider-thumb" part="slider-thumb"></i><b class="bubble"></b>
        </div>${item.showValue ? '<span class="value"></span>' : ""}`;
    const track = wrap.querySelector(".track");
    const svg = track.querySelector("svg");
    const line = svg.querySelector(".track-line");
    const fill = svg.querySelector(".track-fill");
    const thumb = track.querySelector(".slider-thumb");
    const bubble = track.querySelector(".bubble");
    const valueText = wrap.querySelector(".value");

    let current = item.value ?? min;
    let dragging = false;

    const setValue = (value) => {
        const next = snap(value, { min, max, step });
        if (next !== api.get()) api.set(next);
    };
    const valueAt = (clientX) => {
        const box = track.getBoundingClientRect();
        return min + clamp((clientX - box.left) / box.width, 0, 1) * (max - min);
    };

    function draw(value) {
        const width = track.clientWidth || 96;
        const share = (value - min) / (max - min);
        const x = share * width;
        svg.setAttribute("viewBox", `0 0 ${width} ${HEIGHT}`);
        line.setAttribute("d", x < width - 1 ? `M${x.toFixed(1)} ${MIDDLE} H${width}` : "");
        const filled = item.variant === "squiggle" ? squigglePath(x, share) : `M0 ${MIDDLE} H${x.toFixed(1)}`;
        fill.setAttribute("d", x > 1 ? filled : "");
        thumb.style.left = `${share * 100}%`;
        bubble.style.left = `${share * 100}%`;
        bubble.textContent = format(value);
        if (valueText) valueText.textContent = format(value);
        track.setAttribute("aria-valuenow", value);
        track.setAttribute("aria-valuetext", format(value));
    }

    function stopDragging() {
        if (!dragging) return;
        dragging = false;
        wrap.classList.remove("dragging");
        api.busy(false);
    }

    track.addEventListener("pointerdown", (event) => {
        if (event.button > 0) return;
        event.preventDefault();
        capture(track, event);
        dragging = true;
        wrap.classList.add("dragging");
        api.busy(true);
        setValue(valueAt(event.clientX));
    });
    track.addEventListener("pointermove", (event) => {
        if (dragging) setValue(valueAt(event.clientX));
    });
    track.addEventListener("pointerup", stopDragging);
    track.addEventListener("pointercancel", stopDragging);
    track.addEventListener("keydown", (event) => {
        const big = Math.max(step, (max - min) / 10);
        const moves = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: big, PageDown: -big };
        if (event.key in moves) setValue(api.get() + moves[event.key]);
        else if (event.key === "Home") setValue(min);
        else if (event.key === "End") setValue(max);
        else return;
        event.preventDefault();
    });

    const observer = new ResizeObserver(() => draw(current));
    observer.observe(track);
    api.onCleanup(() => observer.disconnect());

    return {
        el: wrap,
        show(value) {
            current = value;
            draw(value);
        },
    };
}
