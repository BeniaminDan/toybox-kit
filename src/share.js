import { hasValue, toText } from "./state.js";

// A link that opens the toy set up exactly as it is now. The toy's own query and hash stay.
export function shareUrl(base, items, state) {
    const url = new URL(base);
    for (const item of items) {
        if (!hasValue(item) || item.type === "readout" || item.remember === false) continue;
        url.searchParams.set(item.id, toText(state[item.id]));
    }
    return url.href;
}
