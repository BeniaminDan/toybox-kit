import { isHex } from "./colour.js";

const NUMBERS = ["slider", "knob", "stepper"];

const optionValue = (option) => option.value ?? option;

// The picks of a choice or swatches item.
export const optionsOf = (item) => (item.type === "swatches" ? item.colours : item.options) ?? [];

// Buttons fire and forget; everything else holds a value.
export const hasValue = (item) => Boolean(item.id) && item.type !== "action" && item.type !== "hold";

export const minOf = (item) => item.min ?? 0;
export const maxOf = (item) => item.max ?? (item.type === "stepper" ? 99 : 100);

export function defaultValue(item) {
    if (item.value !== undefined) return item.value;
    if (NUMBERS.includes(item.type)) return minOf(item);
    switch (item.type) {
        case "choice":
            return optionValue(item.options[0]);
        case "swatches":
            return optionValue(item.colours[0]);
        case "toggle":
            return false;
        case "colour":
            return "#f4efe6";
        case "xy":
            return [0.5, 0.5];
        default:
            return undefined;
    }
}

export function isValid(item, value) {
    if (NUMBERS.includes(item.type)) {
        return typeof value === "number" && Number.isFinite(value) && value >= minOf(item) && value <= maxOf(item);
    }
    switch (item.type) {
        case "choice":
            return item.options.some((option) => optionValue(option) === value);
        case "swatches":
            return item.colours.some((entry) => optionValue(entry) === value);
        case "toggle":
            return typeof value === "boolean";
        case "colour":
            return isHex(value);
        case "xy":
            return Array.isArray(value) && value.length === 2 && value.every((n) => typeof n === "number" && n >= 0 && n <= 1);
        default:
            return value !== undefined;
    }
}

// Values in a link are text; turn them back into what the item holds.
export function fromText(item, text) {
    if (NUMBERS.includes(item.type)) return Number(text);
    if (item.type === "toggle") return text === "true" || text === "1";
    if (item.type === "xy") return text.split(",").map(Number);
    if (item.type === "choice" && typeof optionValue(item.options[0]) === "number") return Number(text);
    return text;
}

export function toText(value) {
    return Array.isArray(value) ? value.map((n) => n.toFixed(2)).join(",") : String(value);
}

// A link beats what was saved, and anything broken falls back to the default.
export function startValue(item, saved, address) {
    if (address[item.id] !== undefined) {
        const fromLink = fromText(item, address[item.id]);
        if (isValid(item, fromLink)) return fromLink;
    }
    if (isValid(item, saved[item.id])) return saved[item.id];
    return defaultValue(item);
}

export function worthSaving(items, state) {
    const values = {};
    for (const item of items) {
        if (hasValue(item) && item.type !== "readout" && item.remember !== false) values[item.id] = state[item.id];
    }
    if (typeof state.sound === "boolean") values.sound = state.sound;
    return values;
}

export function readSaved(storage, key) {
    try {
        return JSON.parse(storage?.getItem(key) ?? "{}") ?? {};
    } catch {
        return {};
    }
}

export function writeSaved(storage, key, values) {
    try {
        storage?.setItem(key, JSON.stringify(values));
    } catch {
        // Private browsing or full storage: the toy still works, it just forgets.
    }
}
