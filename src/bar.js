import { makeHome, makeSystemButtons, showSound } from "./corners.js";
import { controlFor } from "./controls/registry.js";
import { el, escapeHtml } from "./dom.js";
import { loadFont } from "./font.js";
import { createFullscreen } from "./full-screen.js";
import { helpCard } from "./help.js";
import { hintHtml, makeHint } from "./hint.js";
import { icon } from "./icons.js";
import { keyAction } from "./keyboard.js";
import { overflows } from "./layout.js";
import { flatItems, normalise, ROUNDNESS, SIZES } from "./options.js";
import { savePicture } from "./picture.js";
import { popoverSpot } from "./popover.js";
import { createSampler } from "./sampler.js";
import { shareUrl } from "./share.js";
import { isButton, makeSheet } from "./sheet.js";
import { createTicker } from "./sound.js";
import { hasValue, isValid, readSaved, startValue, worthSaving, writeSaved } from "./state.js";
import { accentFixes, isLightScene } from "./tone.js";

const STYLESHEET = new URL("./toybar.css", import.meta.url);
const TONE_EVERY = 450; // ms between looks at the scene behind the bar
const TUCK_AFTER = 1800; // ms before a tucked bar folds away
const NEAR = 70; // px around a tucked bar that bring it back
const HINT_MOVE = 160; // px of pointer movement over the toy that count as "got it"
const LABELLED = ["choice", "swatches", "readout", "colour"];

function storage() {
    try {
        return window.localStorage;
    } catch {
        return null;
    }
}

/**
 * Adds the bar to `host`, the element the toy plays in.
 *
 * @param {HTMLElement} host
 * @param {import("./options.js").ToybarOptions} [options]
 */
export function createToybar(host, options = {}) {
    let config = normalise(options);
    loadFont();
    if (getComputedStyle(host).position === "static") host.style.position = "relative";

    const shell = el("div", "toybar");
    shell.style.cssText = "position:absolute;inset:0;z-index:5;pointer-events:none";
    host.append(shell);
    const shadow = shell.attachShadow({ mode: "open" });
    const stylesheet = el("link", "", { rel: "stylesheet", href: STYLESHEET });
    const root = el("div", "root");
    root.style.visibility = "hidden"; // until the stylesheet arrives
    shadow.append(stylesheet, root);

    const wholePage = host === document.body || host === document.documentElement;
    const storageKey = `toybar:${config.id ?? config.name ?? "toy"}`;
    const saved = config.remember ? readSaved(storage(), storageKey) : {};
    const address = config.readAddress ? Object.fromEntries(new URLSearchParams(location.search)) : {};

    const listeners = new Map();
    const state = Object.create(null); // ids like "constructor" are ordinary ids here
    const views = new Map();
    const known = new Map();
    const ticker = createTicker();
    const sampler = createSampler();
    const fullscreen = createFullscreen(host);
    const stop = new AbortController();

    let ui = {};
    let zones = [];
    let popovers = [];
    let cleanups = [];
    let refitting = 0;
    let idleTimer = 0;
    let toastTimer = 0;
    let busy = 0;
    let pointerOver = false;
    let lastMove = null;
    let moved = 0;
    let barHovered = false;
    let hintGone = false;
    let sheetOpen = false;
    let visible = true;
    let picking = null;
    let picture = null;

    const items = () => flatItems(config.items);
    const listen = (target, type, handler, extra = {}) => target.addEventListener(type, handler, { signal: stop.signal, ...extra });

    function emit(name, ...args) {
        for (const handler of listeners.get(name) ?? []) {
            try {
                handler(...args);
            } catch (error) {
                console.error(error);
            }
        }
    }

    function save() {
        if (config.remember) writeSaved(storage(), storageKey, worthSaving(items(), state));
    }

    function setValue(id, value) {
        state[id] = value;
        for (const view of views.get(id) ?? []) view.show(value);
        // A readout can grow, so check the bar still fits once it has redrawn.
        if (known.get(id)?.type === "readout") refit();
        emit("change", id, value, { ...state });
        emit(id, value);
        save();
    }

    // Which version the floating bits follow: the bar's, or the sheet's on phones.
    function isLight() {
        const compact = root.classList.contains("compact");
        const reference = compact ? (sheetOpen ? ui.sheet : ui.more) : ui.bar;
        return Boolean(reference?.classList.contains("on-light"));
    }

    const tick = () => ticker(config.system.includes("sound") && state.sound === true);

    function markBusy(on) {
        busy = Math.max(0, busy + (on ? 1 : -1));
        wake();
    }

    function toast(text, stay = 1700) {
        if (!ui.toast) return;
        ui.toast.textContent = text;
        ui.toast.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => ui.toast.classList.remove("show"), stay);
    }

    function closePopovers(except) {
        for (const popover of popovers) {
            if (popover === except || !popover.classList.contains("open")) continue;
            popover.classList.remove("open");
            popover.anchor?.setAttribute("aria-expanded", "false");
        }
    }

    function placePopover(popover) {
        const spot = popoverSpot(popover.anchor.getBoundingClientRect(), popover.getBoundingClientRect(), host.getBoundingClientRect(), config.position);
        popover.style.left = `${spot.left}px`;
        popover.style.top = `${spot.top}px`;
    }

    function togglePopover(anchor, popover) {
        const opening = !popover.classList.contains("open");
        closePopovers(popover);
        popover.anchor = anchor;
        popover.classList.toggle("open", opening);
        popover.classList.toggle("on-light", isLight());
        anchor.setAttribute("aria-expanded", String(opening));
        if (opening) placePopover(popover);
        wake();
    }

    function addPopover(popover) {
        root.append(popover);
        popovers.push(popover);
    }

    // Picking a colour from the scene: the next tap on the toy is read, not played.
    function pick(callback) {
        picking = callback;
        host.style.cursor = "crosshair";
        closePopovers();
        toast("Tap the scene to pick a colour");
    }

    function stopPicking() {
        picking = null;
        host.style.cursor = "";
    }

    function controlApi(item, where) {
        return {
            where,
            host,
            get: () => state[item.id],
            set: (value) => setValue(item.id, value),
            fire: () => {
                emit("action", item.id);
                emit(item.id);
            },
            tick,
            busy: markBusy,
            toast,
            isLight,
            position: () => config.position,
            overlay: (node) => ui.overlay.append(node),
            addPopover,
            togglePopover,
            closePopovers,
            canPick: () => Boolean(config.backdrop),
            pick,
            onCleanup: (fn) => cleanups.push(fn),
        };
    }

    function addMenu(item, into) {
        const button = el("button", "pill", { type: "button", "aria-expanded": "false", "aria-haspopup": "true", part: "menu" });
        button.innerHTML = (item.icon ? icon(item.icon) : "") + (item.label ? `<span>${escapeHtml(item.label)}</span>` : "");
        if (!item.label) button.setAttribute("aria-label", "More");
        const popover = el("div", "popover panel", { role: "group", "aria-label": item.label ?? "More" });
        build(item.items ?? [], popover, "popover");
        addPopover(popover);
        button.addEventListener("click", () => togglePopover(button, popover));
        into.append(button);
    }

    function row(item, node) {
        const wrap = el("div", "row");
        if (item.label && LABELLED.includes(item.type)) {
            const label = el("span", "row-label");
            label.textContent = item.label;
            wrap.append(label);
        }
        wrap.append(node);
        return wrap;
    }

    // `where` is "bar", "popover" or "sheet". Outside the bar, controls sit in labelled rows.
    function build(list, into, where) {
        for (const item of list) {
            if (item.type === "sep") {
                if (where === "bar") into.append(el("span", "sep"));
                continue;
            }
            if (where === "sheet" && isButton(item)) continue;
            if (item.type === "menu") {
                if (where === "bar") addMenu(item, into);
                else build(item.items ?? [], into, where);
                continue;
            }

            const make = controlFor(item.type);
            if (!make) {
                console.warn(`Toybar: there is no "${item.type}" control.`);
                continue;
            }
            if (item.id) known.set(item.id, item);
            if (hasValue(item) && !(item.id in state)) state[item.id] = startValue(item, saved, address);

            let view;
            try {
                view = make(item, controlApi(item, where));
            } catch (error) {
                console.error(error);
                continue;
            }
            if (item.title) view.el.title = item.title;
            if (hasValue(item)) {
                if (!views.has(item.id)) views.set(item.id, []);
                views.get(item.id).push(view);
                view.show(state[item.id]);
            }
            into.append(where === "bar" ? view.el : row(item, view.el));
        }
    }

    function toggleSound() {
        state.sound = !state.sound;
        const button = root.querySelector('[data-system="sound"]');
        if (button) showSound(button, state.sound);
        emit("change", "sound", state.sound, { ...state });
        emit("sound", state.sound);
        toast(state.sound ? "Sound on" : "Sound off");
        save();
    }

    function share() {
        const url = shareUrl(config.url ?? location.origin + location.pathname, items(), state);
        const failed = () => toast("Couldn't copy the link");
        try {
            navigator.clipboard.writeText(url).then(() => toast("Link copied"), failed);
        } catch {
            failed();
        }
    }

    // One picture at a time; a second press while saving gets the same one.
    function capture(options = {}) {
        if (picture) return picture;
        closePopovers();
        markBusy(true);
        toast("Saving a picture", 60_000);
        const onProgress = (share) => {
            toast(`Saving a picture ${Math.round(share * 100)}%`, 60_000);
            options.onProgress?.(share);
        };
        picture = savePicture(options.canvas ?? config.backdrop, config.name, { ...options, onProgress })
            .then((result) => {
                toast(result.warnings.length ? "Picture saved. Some parts may be no sharper than the screen." : "Picture saved", 2600);
                emit("capture", result);
                return result;
            })
            .catch((error) => {
                console.error(error);
                toast("Couldn't save the picture");
                throw error;
            })
            .finally(() => {
                picture = null;
                markBusy(false);
            });
        return picture;
    }

    function openHelp() {
        closePopovers();
        ui.cover.classList.add("open");
        ui.cover.querySelector(".close").focus({ preventScroll: true });
        wake();
    }

    function closeHelp() {
        ui.cover.classList.remove("open");
        wake();
    }

    function hideHint() {
        if (!config.hint || hintGone) return;
        hintGone = true;
        ui.hint.classList.add("gone");
    }

    function makeTuckButton() {
        const button = el("button", "hint-pill tuck-button", { type: "button", "aria-label": "Show controls" });
        button.innerHTML = icon("sliders") + '<span class="hint-label">Controls</span>';
        for (const type of ["click", "pointerenter", "focus"]) button.addEventListener(type, wake);
        return button;
    }

    function makeMoreButton() {
        const button = el("button", "hint-pill more", { type: "button", "aria-label": "Controls", "aria-expanded": "false" });
        button.innerHTML = icon("sliders", 18) + '<span class="hint-label">Controls</span>';
        button.addEventListener("click", () => setSheet(true));
        return button;
    }

    function makeBar() {
        const bar = el("div", "bar panel", { role: "toolbar", "aria-label": `${config.name || "Toy"} controls`, part: "bar" });
        build(config.items, bar, "bar");
        bar.addEventListener("pointerenter", () => {
            barHovered = true;
            wake();
        });
        bar.addEventListener("pointerleave", () => {
            barHovered = false;
            wake();
        });
        return bar;
    }

    function setSheet(open) {
        sheetOpen = open;
        ui.sheet.classList.toggle("open", open);
        ui.more.setAttribute("aria-expanded", String(open));
        if (open) {
            ui.sheet.querySelector(".sheet-head button").focus({ preventScroll: true });
            setTimeout(updateTone, 380); // once it has slid up
        }
        wake();
    }

    function applyTokens() {
        const set = (name, value) => (value == null ? shell.style.removeProperty(name) : shell.style.setProperty(name, value));
        set("--tb-height", `${SIZES[config.size] ?? SIZES.medium}px`);
        set("--tb-radius", ROUNDNESS[config.roundness] ?? ROUNDNESS.round);
        set("--tb-accent", config.theme.accent);
        set("--tb-accent-ink", config.theme.accentInk);
        for (const [name, value] of Object.entries(accentFixes(config.theme.accent))) set(name, value);
    }

    function render() {
        for (const fn of cleanups) fn();
        cleanups = [];
        closePopovers();
        root.replaceChildren();
        views.clear();
        popovers = [];

        root.className = `root at-${config.position} layout-${config.style}${config.stripes ? "" : " flat"}`;
        applyTokens();

        if (config.system.includes("sound") && typeof state.sound !== "boolean") {
            state.sound = typeof saved.sound === "boolean" ? saved.sound : config.soundOn;
        }
        const more = makeMoreButton();
        const closeSheet = () => {
            setSheet(false);
            more.focus({ preventScroll: true });
        };
        const actions = { share, capture: () => capture().catch(() => {}), sound: toggleSound, help: openHelp, fullscreen: fullscreen.toggle };

        ui = {
            bar: makeBar(),
            home: makeHome(config),
            system: makeSystemButtons(config.system, actions, state.sound),
            tuck: config.style === "tuck" ? makeTuckButton() : null,
            hint: makeHint(config.name, config.hint, hintGone),
            toast: el("div", "toast panel", { role: "status" }),
            more,
            sheet: makeSheet(config.name, config.items, items().filter(isButton), build, closeSheet),
            cover: helpCard(config, items(), closeHelp),
            overlay: el("div", "overlay"),
        };
        root.append(...Object.values(ui).filter(Boolean));
        zones = [ui.bar, ui.home, ui.system, ui.tuck, ui.more, ui.hint, ui.sheet].filter(Boolean);

        fit();
        updateTone();
        wake();
    }

    function refit() {
        cancelAnimationFrame(refitting);
        refitting = requestAnimationFrame(fit);
    }

    // A bar while it fits, one button and a sheet when it doesn't.
    function fit() {
        if (!ui.bar) return;
        root.classList.remove("compact");
        const compact = config.layout === "sheet" || (config.layout === "auto" && overflows(ui.bar, host.getBoundingClientRect(), config));
        root.classList.toggle("compact", compact);
        if (!compact && sheetOpen) setSheet(false);
    }

    // Each piece looks at the scene behind it and picks the white or the dark version.
    function updateTone() {
        if (!ui.bar) return;
        if (config.tone !== "auto") {
            for (const zone of zones) zone.classList.toggle("on-light", config.tone === "light");
        } else if (visible && !document.hidden) {
            for (const zone of zones) {
                if (zone === ui.sheet && !sheetOpen) continue;
                const box = zone.getBoundingClientRect();
                if (!box.width || !box.height) continue;
                const value = sampler.brightness(config.backdrop, box);
                if (value != null) zone.classList.toggle("on-light", isLightScene(zone.classList.contains("on-light"), value));
            }
        }
        const light = isLight();
        for (const popover of popovers) if (!popover.classList.contains("open")) popover.classList.toggle("on-light", light);
        ui.toast.classList.toggle("on-light", light);
        ui.cover.firstElementChild.classList.toggle("on-light", light);
    }

    // Hiding while the toy plays, if asked to. Never while someone is using the bar.
    function wake() {
        root.classList.remove("idle");
        clearTimeout(idleTimer);
        const after = config.style === "tuck" ? config.autoHide || TUCK_AFTER : config.autoHide;
        if (!after) return;
        idleTimer = setTimeout(() => {
            const keyboard = root.querySelector(":focus-visible");
            const inUse =
                busy > 0 ||
                barHovered ||
                sheetOpen ||
                picking ||
                popovers.some((p) => p.classList.contains("open")) ||
                ui.cover.classList.contains("open") ||
                (keyboard && !keyboard.classList.contains("tuck-button"));
            if (inUse) wake();
            else root.classList.add("idle");
        }, after);
    }

    function nearBar(event) {
        const box = ui.bar?.getBoundingClientRect();
        if (!box?.width) return false;
        return event.clientX > box.left - NEAR && event.clientX < box.right + NEAR && event.clientY > box.top - NEAR && event.clientY < box.bottom + NEAR;
    }

    function onEscape() {
        if (picking) {
            stopPicking();
            toast("Cancelled");
        } else if (ui.cover.classList.contains("open")) closeHelp();
        else if (popovers.some((p) => p.classList.contains("open"))) closePopovers();
        else if (sheetOpen) setSheet(false);
        else if (fullscreen.faked) fullscreen.toggle();
    }

    listen(stylesheet, "load", () => {
        root.style.visibility = "";
        fit();
        updateTone();
    });
    listen(stylesheet, "error", () => (root.style.visibility = ""));

    listen(host, "pointermove", (event) => {
        // Toys played by moving never get a tap, so moving around a bit also hides the hint.
        if (!event.composedPath().includes(shell)) {
            if (lastMove) moved += Math.hypot(event.clientX - lastMove.x, event.clientY - lastMove.y);
            lastMove = { x: event.clientX, y: event.clientY };
            if (moved > HINT_MOVE) hideHint();
        }
        if (config.style === "tuck") {
            if (nearBar(event)) wake();
        } else if (config.autoHide) wake();
    });

    listen(
        host,
        "pointerdown",
        (event) => {
            if (!picking || event.composedPath().includes(shell)) return;
            event.stopPropagation();
            event.preventDefault();
            const hex = sampler.colourAt(config.backdrop, event.clientX, event.clientY);
            const done = picking;
            stopPicking();
            if (hex) done(hex);
        },
        { capture: true },
    );

    listen(host, "pointerdown", (event) => {
        const path = event.composedPath();
        if (!path.includes(shell)) {
            hideHint();
            closePopovers();
        } else if (!popovers.some((p) => path.includes(p) || path.includes(p.anchor))) {
            closePopovers();
        }
        if (config.style !== "tuck") wake();
    });

    listen(host, "pointerenter", () => (pointerOver = true));
    listen(host, "pointerleave", () => (pointerOver = false));

    // Keys only count while the pointer is over the toy or focus is in the bar.
    listen(document, "keydown", (event) => {
        const focused = Boolean(shadow.activeElement);
        if ((!pointerOver && !focused && !wholePage) || event.metaKey || event.ctrlKey || event.altKey) return;
        if (event.composedPath()[0]?.closest?.("input, textarea, select, [contenteditable]")) return;
        if (event.key === "Escape") return onEscape();
        // A focused control handles its own keys.
        if (focused && /^(Arrow|Home|End|Page|Tab| |Enter)/.test(event.key)) return;

        const todo = keyAction(event.key, items(), config.system);
        if (!todo) return;
        if (todo.kind === "choose") setValue(todo.id, todo.value);
        else if (todo.kind === "toggle") setValue(todo.id, !state[todo.id]);
        else if (todo.kind === "fire") {
            emit("action", todo.id);
            emit(todo.id);
        } else root.querySelector(`[data-system="${todo.name}"]`)?.click();
        wake();
    });

    const resize = new ResizeObserver(() => {
        fit();
        updateTone();
        for (const popover of popovers) if (popover.classList.contains("open")) placePopover(popover);
    });
    resize.observe(host);

    const seen = new IntersectionObserver((entries) => {
        visible = entries.at(-1).isIntersecting;
        if (visible) updateTone();
    });
    seen.observe(host);

    const toneTimer = setInterval(() => {
        if (config.tone === "auto" && config.backdrop) updateTone();
    }, TONE_EVERY);

    render();

    const api = {
        on(name, handler) {
            if (!listeners.has(name)) listeners.set(name, []);
            listeners.get(name).push(handler);
            return api;
        },
        off(name, handler) {
            listeners.set(name, (listeners.get(name) ?? []).filter((h) => h !== handler));
            return api;
        },
        get: (id) => state[id],
        state: () => ({ ...state }),
        // Values from the toy, like a score. Ignored if they don't fit the control.
        set(id, value) {
            const item = known.get(id);
            if (item && item.type !== "readout" && !isValid(item, value)) return api;
            setValue(id, value);
            return api;
        },
        hint(text) {
            config.hint = text;
            hintGone = !text;
            ui.hint.innerHTML = hintHtml(config.name, text);
            ui.hint.classList.toggle("gone", !text);
            return api;
        },
        toast(text) {
            toast(text);
            return api;
        },
        capture,
        update(changes) {
            config = normalise({ ...config, ...changes, theme: { ...config.theme, ...changes.theme } });
            render();
            return api;
        },
        destroy() {
            stop.abort();
            resize.disconnect();
            seen.disconnect();
            clearInterval(toneTimer);
            clearTimeout(idleTimer);
            clearTimeout(toastTimer);
            for (const fn of cleanups) fn();
            fullscreen.restore();
            host.style.cursor = "";
            shell.remove();
        },
        element: shell,
    };
    return api;
}
