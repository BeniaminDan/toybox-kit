import { capture, el, escapeHtml } from "../dom.js";
import { popoverSpot } from "../popover.js";
import { clamp } from "../values.js";

const BIG = 160; // px, the pad while dragging
const INSET = 12;
const AREA = BIG - INSET * 2;
const TRAIL = 700; // ms a trail dot lasts

const tidy = (n) => Math.round(clamp(n, 0, 1) * 1000) / 1000;

// Two values at once, from 0 to 1. Press it and it grows into a big pad.
export function xy(item, api) {
    const label = item.label ?? "Pad";
    const wrap = el("div", "xy", { part: "xy" });
    wrap.innerHTML = `<div class="xy-pad" role="slider" tabindex="0" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}: press and drag"><i class="puck"></i></div>${
        item.showLabel === false ? "" : `<span class="label">${escapeHtml(label)}</span>`
    }`;
    const pad = wrap.firstChild;
    const smallPuck = pad.firstChild;

    let current = item.value ?? [0.5, 0.5];
    let drag = null;
    let big = null;

    const setValue = ([x, y]) => api.set([tidy(x), tidy(y)]);

    function place([x, y]) {
        smallPuck.style.left = `calc(4px + ${x} * (100% - 8px))`;
        smallPuck.style.top = `calc(4px + ${y} * (100% - 8px))`;
        if (!big) return;
        big.puck.style.left = `${INSET + x * AREA}px`;
        big.puck.style.top = `${INSET + y * AREA}px`;
        big.trail.push({ x, y, at: performance.now() });
    }

    function drawBig() {
        if (!big) return;
        const { ctx, ink, accent } = big;
        const now = performance.now();
        const scale = 2; // the canvas is drawn at twice the size for sharp dots
        ctx.clearRect(0, 0, BIG * scale, BIG * scale);

        ctx.fillStyle = ink;
        ctx.globalAlpha = 0.28;
        for (let gy = INSET; gy <= BIG - INSET; gy += 8.5) {
            for (let gx = INSET; gx <= BIG - INSET; gx += 8.5) {
                ctx.beginPath();
                ctx.arc(gx * scale, gy * scale, 1.6, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        big.trail = big.trail.filter((dot) => now - dot.at < TRAIL);
        ctx.fillStyle = accent;
        for (const dot of big.trail) {
            const life = 1 - (now - dot.at) / TRAIL;
            ctx.globalAlpha = life * 0.45;
            ctx.beginPath();
            ctx.arc((INSET + dot.x * AREA) * scale, (INSET + dot.y * AREA) * scale, 4 + life * 8, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        big.frame = requestAnimationFrame(drawBig);
    }

    function openBig() {
        const node = el("div", `xy-big panel${api.isLight() ? " on-light" : ""}`);
        const spot = popoverSpot(pad.getBoundingClientRect(), { width: BIG, height: BIG }, api.host.getBoundingClientRect(), api.position());
        node.style.left = `${spot.left}px`;
        node.style.top = `${spot.top}px`;
        node.innerHTML = `<canvas width="${BIG * 2}" height="${BIG * 2}"></canvas><i class="puck"></i>${
            item.xLabel ? `<span class="axis x">${escapeHtml(item.xLabel)}</span>` : ""
        }${item.yLabel ? `<span class="axis y">${escapeHtml(item.yLabel)}</span>` : ""}`;
        api.overlay(node);

        const style = getComputedStyle(node);
        big = {
            node,
            ctx: node.querySelector("canvas").getContext("2d"),
            puck: node.querySelector(".puck"),
            ink: style.color,
            accent: style.getPropertyValue("--accent").trim() || style.color,
            trail: [],
            frame: 0,
        };
        place(current);
        drawBig();
    }

    function closeBig() {
        if (!big) return;
        cancelAnimationFrame(big.frame);
        const { node } = big;
        big = null;
        node.classList.add("out");
        setTimeout(() => node.remove(), 180);
    }

    pad.addEventListener("pointerdown", (event) => {
        if (event.button > 0) return;
        event.preventDefault();
        capture(pad, event);
        drag = { x: event.clientX, y: event.clientY, value: current.slice() };
        api.busy(true);
        openBig();
    });
    // Moves are relative, like a trackpad, so the puck never jumps under the finger.
    pad.addEventListener("pointermove", (event) => {
        if (!drag) return;
        const speed = event.shiftKey ? 0.25 : 1;
        setValue([
            drag.value[0] + ((event.clientX - drag.x) / AREA) * speed,
            drag.value[1] + ((event.clientY - drag.y) / AREA) * speed,
        ]);
    });
    const stopDragging = () => {
        if (!drag) return;
        drag = null;
        api.busy(false);
        closeBig();
    };
    pad.addEventListener("pointerup", stopDragging);
    pad.addEventListener("pointercancel", stopDragging);
    pad.addEventListener("dblclick", () => setValue(item.value ?? [0.5, 0.5]));
    pad.addEventListener("keydown", (event) => {
        const step = event.shiftKey ? 0.01 : 0.05;
        const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
        if (!move) return;
        event.preventDefault();
        setValue([current[0] + move[0], current[1] + move[1]]);
    });
    api.onCleanup(closeBig);

    return {
        el: wrap,
        show(value) {
            current = value;
            place(value);
            pad.setAttribute("aria-valuetext", `${Math.round(value[0] * 100)} across, ${Math.round(value[1] * 100)} down`);
        },
    };
}
