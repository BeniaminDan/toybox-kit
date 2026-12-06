import { capture, el, escapeHtml, replay } from "../dom.js";
import { hexToHsl, hslToHex } from "../colour.js";
import { icon } from "../icons.js";
import { clamp } from "../values.js";
import { openWheel } from "./colour-wheel.js";

const PALETTE = ["#f2c14e", "#f78154", "#b4436c", "#3e7cb1", "#4d9078", "#7fb069", "#f4efe6"];
const HOLD_FOR = 260; // ms before a press becomes the wheel
const DRAG_START = 7; // px of movement that opens the wheel straight away
const RECENT = 5;
const DARKEST = 15;
const LIGHTEST = 88;

const swatch = (colour, extra = "") => `<button type="button" class="swatch" data-colour="${colour}" aria-label="${extra}Colour ${colour}"></button>`;

// Toys forbid inline style attributes, so colours are set from script.
function paintSwatches(container) {
    for (const button of container.querySelectorAll(".swatch")) button.style.setProperty("--c", button.dataset.colour);
}

// A colour dot. Tap: palette, colour strips, recent colours and a picker for the scene.
// Press, hold and drag: a colour wheel.
export function colour(item, api) {
    const label = item.label ?? "Colour";
    const saturation = item.saturation ?? 80;

    const wrap = el("div", "colour", { part: "colour" });
    const orbButton = el("button", "orb-frame", {
        type: "button",
        "aria-label": `${label}: tap for colours, or hold and drag for a colour wheel`,
        "aria-haspopup": "dialog",
        "aria-expanded": "false",
        title: `${label}: tap, or hold and drag`,
    });
    const orb = el("i", "orb", { part: "colour-orb" });
    orbButton.append(orb);
    wrap.append(orbButton);
    if (item.showLabel) wrap.insertAdjacentHTML("beforeend", `<span class="label">${escapeHtml(label)}</span>`);

    const panel = el("div", "popover panel colour-panel", { role: "dialog", "aria-label": label });
    panel.innerHTML = `<div class="colour-grid">${(item.colours ?? PALETTE).map((c) => swatch(c)).join("")}</div>
        <div class="strip hue" role="slider" tabindex="0" aria-label="Hue" aria-valuemin="0" aria-valuemax="360"><i></i></div>
        <div class="strip lightness" role="slider" tabindex="0" aria-label="Brightness" aria-valuemin="${DARKEST}" aria-valuemax="${LIGHTEST}"><i></i></div>
        <div class="colour-row"><span class="recent"></span>${api.canPick() ? `<button type="button" class="icon-button picker" aria-label="Pick a colour from the scene" title="Pick from the scene">${icon("picker")}</button>` : ""}<code class="hex"></code></div>`;
    paintSwatches(panel);
    api.addPopover(panel);
    const hueStrip = panel.querySelector(".hue");
    const lightStrip = panel.querySelector(".lightness");
    const recentRow = panel.querySelector(".recent");
    const hexText = panel.querySelector(".hex");

    // The strips edit hue and lightness directly, so keep them rather than re-reading a rounded hex.
    let hsl = [0, saturation, 55];
    let lastHex = null;
    let recent = [];

    function setLive(hex) {
        lastHex = hex;
        if (hex !== api.get()) api.set(hex);
    }

    function commit(hex) {
        setLive(hex);
        recent = [hex, ...recent.filter((c) => c !== hex)].slice(0, RECENT);
        recentRow.innerHTML = recent.map((c) => swatch(c, "Recent ")).join("");
        paintSwatches(recentRow);
        replay(orb, "splash");
    }

    const setFromHsl = () => setLive(hslToHex(...hsl));

    panel.addEventListener("click", (event) => {
        const chosen = event.target.closest(".swatch");
        if (chosen) {
            commit(chosen.dataset.colour);
            api.tick();
        }
        if (event.target.closest(".picker")) {
            api.closePopovers();
            api.pick((hex) => {
                commit(hex);
                api.toast(`Picked ${hex}`);
            });
        }
    });

    function strip(node, fromShare, nudge) {
        node.addEventListener("pointerdown", (event) => {
            event.preventDefault();
            capture(node, event);
            const move = (e) => {
                const box = node.getBoundingClientRect();
                fromShare(clamp((e.clientX - box.left) / box.width, 0, 1));
                setFromHsl();
            };
            const end = () => {
                node.removeEventListener("pointermove", move);
                node.removeEventListener("pointerup", end);
                node.removeEventListener("pointercancel", end);
                commit(api.get());
            };
            move(event);
            node.addEventListener("pointermove", move);
            node.addEventListener("pointerup", end);
            node.addEventListener("pointercancel", end);
        });
        node.addEventListener("keydown", (event) => {
            const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
            if (!direction) return;
            event.preventDefault();
            nudge(direction);
            setFromHsl();
        });
    }

    // A grey has no hue, so moving the hue strip brings the colour back.
    const ensureColourful = () => {
        if (hsl[1] < 25) hsl[1] = saturation;
    };
    strip(
        hueStrip,
        (share) => {
            hsl[0] = share * 360;
            ensureColourful();
        },
        (direction) => {
            hsl[0] = (hsl[0] + direction * 6 + 360) % 360;
            ensureColourful();
        },
    );
    strip(
        lightStrip,
        (share) => (hsl[2] = DARKEST + share * (LIGHTEST - DARKEST)),
        (direction) => (hsl[2] = clamp(hsl[2] + direction * 3, DARKEST, LIGHTEST)),
    );

    // Tap opens the panel; a long press or a drag opens the wheel.
    let pressTimer = 0;
    let pressStart = null;
    let wheel = null;

    function startWheel(x, y) {
        api.closePopovers();
        api.busy(true);
        wheel = openWheel(api, orbButton, saturation, setLive);
        wheel.move(x, y);
    }

    function endPress(keep) {
        clearTimeout(pressTimer);
        pressTimer = 0;
        pressStart = null;
        if (!wheel) return;
        const result = wheel.close(keep);
        wheel = null;
        api.busy(false);
        setLive(result.colour);
        if (result.changed) {
            commit(result.colour);
            api.tick();
        }
    }

    orbButton.addEventListener("pointerdown", (event) => {
        if (event.button > 0) return;
        capture(orbButton, event);
        pressStart = { x: event.clientX, y: event.clientY };
        pressTimer = setTimeout(() => {
            pressTimer = 0;
            if (pressStart) startWheel(pressStart.x, pressStart.y);
        }, HOLD_FOR);
    });
    orbButton.addEventListener("pointermove", (event) => {
        if (!pressStart) return;
        if (!wheel && Math.hypot(event.clientX - pressStart.x, event.clientY - pressStart.y) > DRAG_START) {
            clearTimeout(pressTimer);
            pressTimer = 0;
            startWheel(event.clientX, event.clientY);
        }
        wheel?.move(event.clientX, event.clientY);
    });
    orbButton.addEventListener("pointerup", () => {
        if (!pressStart) return;
        const tapped = pressTimer && !wheel;
        endPress(true);
        if (tapped) api.togglePopover(orbButton, panel);
    });
    orbButton.addEventListener("pointercancel", () => endPress(false));
    orbButton.addEventListener("click", (event) => {
        if (event.detail === 0) api.togglePopover(orbButton, panel);
    });
    orbButton.addEventListener("contextmenu", (event) => event.preventDefault());
    api.onCleanup(() => clearTimeout(pressTimer));

    function showStrips(value) {
        const [h, s, l] = hsl;
        const sat = Math.max(s, 40);
        const mid = clamp(l, 42, 62);
        const hues = [0, 60, 120, 180, 240, 300, 360].map((x) => hslToHex(x, sat, mid));
        hueStrip.style.background = `linear-gradient(90deg, ${hues.join(", ")})`;
        lightStrip.style.background = `linear-gradient(90deg, ${hslToHex(h, sat, DARKEST)}, ${hslToHex(h, sat, 52)}, ${hslToHex(h, sat, LIGHTEST)})`;
        hueStrip.firstChild.style.left = `${(h / 360) * 100}%`;
        lightStrip.firstChild.style.left = `${clamp((l - DARKEST) / (LIGHTEST - DARKEST), 0, 1) * 100}%`;
        for (const thumb of [hueStrip.firstChild, lightStrip.firstChild]) thumb.style.setProperty("--c", value);
        hueStrip.setAttribute("aria-valuenow", Math.round(h));
        lightStrip.setAttribute("aria-valuenow", Math.round(l));
    }

    return {
        el: wrap,
        show(value) {
            if (value !== lastHex) {
                hsl = hexToHsl(value);
                lastHex = value;
            }
            orb.style.background = value;
            orb.style.setProperty("--c", value);
            hexText.textContent = value;
            showStrips(value);
            for (const button of panel.querySelectorAll(".colour-grid .swatch")) {
                button.setAttribute("aria-pressed", String(button.dataset.colour.toLowerCase() === value.toLowerCase()));
            }
        },
    };
}
