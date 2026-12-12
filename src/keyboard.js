import { optionsOf } from "./state.js";

const keysOf = (thing) => (thing && typeof thing === "object" ? [].concat(thing.key ?? []) : []);
const matches = (thing, key) => keysOf(thing).some((k) => k.toLowerCase() === key);
const pickerOf = (items) => items.find((item) => item.type === "choice" || item.type === "swatches");
const valueOf = (option) => option.value ?? option;

// What a key does: pick a mode or colour, flip a toggle, press a button, or use a built-in one.
// Options with their own `key` keep it; number keys go through the rest in order.
export function keyAction(key, items, system) {
    const k = key.toLowerCase();

    const picker = pickerOf(items);
    if (picker) {
        const options = optionsOf(picker);
        const own = options.find((option) => matches(option, k));
        if (own !== undefined) return { kind: "choose", id: picker.id, value: valueOf(own) };
        if (/^[1-9]$/.test(k)) {
            const option = options.filter((o) => !keysOf(o).length)[Number(k) - 1];
            if (option !== undefined) return { kind: "choose", id: picker.id, value: valueOf(option) };
        }
    }

    if (k === "m" && system.includes("sound")) return { kind: "system", name: "sound" };
    if (k === "f" && system.includes("fullscreen")) return { kind: "system", name: "fullscreen" };
    if (k === "?" && system.includes("help")) return { kind: "system", name: "help" };
    if (k === "p" && system.includes("capture")) return { kind: "system", name: "capture" };

    const item = items.find((i) => matches(i, k));
    if (item?.type === "action") return { kind: "fire", id: item.id };
    if (item?.type === "toggle") return { kind: "toggle", id: item.id };
    return null;
}

const keyName = (key) => (key.length === 1 ? key.toUpperCase() : key);

// The key lines on the help card. `keys` with `range` read "1–7", otherwise "0 / R".
export function keyHints(items, system) {
    const hints = [];
    const picker = pickerOf(items);
    if (picker) {
        const options = optionsOf(picker);
        const numbered = Math.min(9, options.filter((o) => !keysOf(o).length).length);
        const text = (picker.label ?? (picker.type === "swatches" ? "colour" : "mode")).toLowerCase();
        if (numbered) hints.push({ keys: ["1", String(numbered)], range: true, text });
        for (const option of options.filter((o) => keysOf(o).length)) {
            hints.push({ keys: keysOf(option).map(keyName), text: (option.label ?? valueOf(option)).toLowerCase() });
        }
    }
    if (system.includes("sound")) hints.push({ keys: ["M"], text: "sound on or off" });
    if (system.includes("fullscreen")) hints.push({ keys: ["F"], text: "full screen" });
    if (system.includes("capture")) hints.push({ keys: ["P"], text: "save a picture" });
    for (const item of items) {
        if (keysOf(item).length) hints.push({ keys: keysOf(item).map(keyName), text: item.label });
    }
    hints.push({ keys: ["Esc"], text: "closes menus" });
    return hints;
}
