import { hasValue, toText } from "./state.js";

// A link that opens the toy set up exactly as it is now.
export function shareUrl(base, items, state) {
    const params = new URLSearchParams();
    for (const item of items) {
        if (!hasValue(item) || item.type === "readout" || item.remember === false) continue;
        params.set(item.id, toText(state[item.id]));
    }
    return `${base}?${params}`;
}
