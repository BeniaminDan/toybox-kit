import { capture, el, escapeHtml } from "../dom.js";
import { maxOf, minOf } from "../state.js";
import { snap } from "../values.js";

const START = -2.36; // radians from the top, about -135°
const END = 2.36;
const DRAG_RANGE = 170; // px of drag for the whole range
const FINE_RANGE = 640; // with Shift held

let count = 0;

const point = (angle, r) => [20 + r * Math.sin(angle), 20 - r * Math.cos(angle)];
const pointText = (angle, r) => point(angle, r).map((n) => n.toFixed(2)).join(" ");

export function arcPath(from, to, r) {
    if (to - from < 0.02) return "";
    const large = to - from > Math.PI ? 1 : 0;
    return `M${pointText(from, r)} A${r} ${r} 0 ${large} 1 ${pointText(to, r)}`;
}

// Turn by dragging up or sideways, scrolling or arrow keys. Double-click resets.
// With `detents` it snaps to that many positions and ticks on each one.
export function knob(item, api) {
    const min = minOf(item);
    const max = maxOf(item);
    const detents = item.detents ?? 0;
    const label = item.label ?? item.id;
    const unit = detents > 1 ? (max - min) / (detents - 1) : item.step ?? 1;
    const format = (v) => (item.format ? item.format(v) : String(v));
    const stripes = `knob-stripes-${++count}`;

    const ticks = [];
    for (let i = 0; detents > 1 && i < detents; i++) {
        const angle = START + (i / (detents - 1)) * (END - START);
        const [x1, y1] = point(angle, 19.2);
        const [x2, y2] = point(angle, 20.6);
        ticks.push(`<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}"/>`);
    }

    const wrap = el("div", "knob-control", { part: "knob" });
    wrap.innerHTML = `<div class="dial" role="slider" tabindex="0" aria-label="${escapeHtml(label)}" aria-valuemin="${min}" aria-valuemax="${max}" title="${escapeHtml(label)}: drag, scroll or use the arrow keys">
            <svg viewBox="0 0 40 40" aria-hidden="true">
                <defs><pattern id="${stripes}" width="2.4" height="2.4" patternUnits="userSpaceOnUse"><path class="knob-stripes" d="M-.6 .6L.6 -.6M0 2.4L2.4 0M1.8 3L3 1.8"/></pattern></defs>
                <g class="knob-ticks">${ticks.join("")}</g>
                <circle class="knob-shadow" cx="18.2" cy="21.8" r="11" fill="url(#${stripes})"/>
                <path class="knob-track" d="${arcPath(START, END, 16)}"/>
                <path class="knob-value" part="knob-value"/>
                <circle class="knob-body" cx="20" cy="20" r="11"/>
                <line class="knob-pointer" x1="20" y1="17" x2="20" y2="11.5"/>
            </svg>
            <b class="bubble"></b>
        </div>${item.showLabel === false ? "" : `<span class="label">${escapeHtml(label)}</span>`}`;
    const dial = wrap.querySelector(".dial");
    const valueArc = dial.querySelector(".knob-value");
    const pointer = dial.querySelector(".knob-pointer");
    const bubble = dial.querySelector(".bubble");

    function setValue(value) {
        const next = snap(value, { min, max, step: item.step ?? 1, detents });
        if (next === api.get()) return;
        api.set(next);
        if (detents > 1) api.tick();
    }

    let drag = null;
    let scrollTimer = 0;

    dial.addEventListener("pointerdown", (event) => {
        if (event.button > 0) return;
        event.preventDefault();
        capture(dial, event);
        drag = { x: event.clientX, y: event.clientY, value: api.get() };
        wrap.classList.add("dragging");
        api.busy(true);
    });
    dial.addEventListener("pointermove", (event) => {
        if (!drag) return;
        const moved = event.clientX - drag.x - (event.clientY - drag.y);
        setValue(drag.value + (moved / (event.shiftKey ? FINE_RANGE : DRAG_RANGE)) * (max - min));
    });
    const stopDragging = () => {
        if (!drag) return;
        drag = null;
        wrap.classList.remove("dragging");
        api.busy(false);
    };
    dial.addEventListener("pointerup", stopDragging);
    dial.addEventListener("pointercancel", stopDragging);

    dial.addEventListener(
        "wheel",
        (event) => {
            event.preventDefault();
            const amount = detents > 1 ? unit : Math.max(unit, (max - min) / 40);
            setValue(api.get() + (event.deltaY < 0 ? amount : -amount));
            wrap.classList.add("dragging");
            clearTimeout(scrollTimer);
            scrollTimer = setTimeout(() => wrap.classList.remove("dragging"), 700);
        },
        { passive: false },
    );
    dial.addEventListener("dblclick", () => setValue(item.value ?? min));
    dial.addEventListener("keydown", (event) => {
        const big = detents > 1 ? unit : Math.max(unit, (max - min) / 10);
        const moves = { ArrowUp: unit, ArrowRight: unit, ArrowDown: -unit, ArrowLeft: -unit, PageUp: big, PageDown: -big };
        if (event.key in moves) setValue(api.get() + moves[event.key]);
        else if (event.key === "Home") setValue(min);
        else if (event.key === "End") setValue(max);
        else return;
        event.preventDefault();
    });
    api.onCleanup(() => clearTimeout(scrollTimer));

    return {
        el: wrap,
        show(value) {
            const angle = START + ((value - min) / (max - min)) * (END - START);
            valueArc.setAttribute("d", arcPath(START, angle, 16));
            pointer.setAttribute("transform", `rotate(${((angle * 180) / Math.PI).toFixed(1)} 20 20)`);
            bubble.textContent = format(value);
            dial.setAttribute("aria-valuenow", value);
            dial.setAttribute("aria-valuetext", format(value));
        },
    };
}
