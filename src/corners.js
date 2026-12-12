import { el, escapeHtml } from "./dom.js";
import { icon } from "./icons.js";

function isFramed() {
    try {
        return window.self !== window.top;
    } catch {
        return true;
    }
}

export function makeHome({ system, home }) {
    if (!system.includes("home") || (home.hideWhenFramed && isFramed())) return null;
    const corner = el("div", "corner top-left");
    const link = el("a", "pattern-button home", { href: home.href, target: "_top", part: "home" });
    link.innerHTML = icon("home") + `<span>${escapeHtml(home.label)}</span>`;
    if (home.onClick) link.addEventListener("click", home.onClick);
    corner.append(link);
    return corner;
}

export function hintPill(name, label, onClick, system = "") {
    const button = el("button", "hint-pill", { type: "button", "aria-label": label });
    if (system) button.dataset.system = system;
    button.innerHTML = icon(name) + `<span class="hint-label">${escapeHtml(label)}</span>`;
    button.addEventListener("click", onClick);
    return button;
}

export function showSound(button, on) {
    button.innerHTML = icon(on ? "soundOn" : "soundOff") + `<span class="hint-label">${on ? "Sound on" : "Sound off"}</span>`;
    button.setAttribute("aria-pressed", String(on));
}

// The built-in buttons, top right. `actions` maps each system name to its handler.
export function makeSystemButtons(system, actions, soundOn) {
    const corner = el("div", "corner top-right", { part: "system" });
    if (system.includes("share")) corner.append(hintPill("share", "Copy a link to this setup", actions.share));
    if (system.includes("capture")) corner.append(hintPill("camera", "Save a picture", actions.capture, "capture"));
    if (system.includes("sound")) {
        const button = hintPill("soundOn", "Sound", actions.sound, "sound");
        showSound(button, soundOn);
        corner.append(button);
    }
    if (system.includes("help")) corner.append(hintPill("help", "How to play", actions.help, "help"));
    if (system.includes("fullscreen")) corner.append(hintPill("fullscreen", "Full screen", actions.fullscreen, "fullscreen"));
    return corner.childElementCount ? corner : null;
}
