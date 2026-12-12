export const SIZES = { small: 28, medium: 34, large: 40 };
export const ROUNDNESS = { round: "999px", soft: "14px" };

const HOME = { href: "https://beniamindan.com/playground", label: "More fun", hideWhenFramed: true };

const DEFAULTS = {
    name: "",
    hint: "",
    help: [],
    style: "frame",
    tone: "auto",
    stripes: true,
    position: "bottom",
    size: "medium",
    roundness: "round",
    layout: "auto",
    autoHide: 0,
    remember: false,
    readAddress: false,
    system: ["home", "capture", "sound", "help", "fullscreen"],
    soundOn: false,
    items: [],
};

export function normalise(options = {}) {
    return {
        ...DEFAULTS,
        ...options,
        theme: { ...options.theme },
        home: { ...HOME, ...options.home },
    };
}

// Menus only group controls; most code wants the controls themselves.
export function flatItems(items) {
    return items.flatMap((item) => (item.type === "menu" ? flatItems(item.items) : [item]));
}
