export const SIZES = { small: 28, medium: 34, large: 40 };
export const ROUNDNESS = { round: "999px", soft: "14px" };

/**
 * @typedef {object} Item A control. `type` picks it; the README lists each type's extras.
 * @property {"choice"|"toggle"|"action"|"hold"|"slider"|"knob"|"stepper"|"colour"|"swatches"|"xy"|"readout"|"menu"|"sep"|string} type
 * @property {string} [id] Name for `bar.on`, `bar.get` and saved values.
 * @property {string} [label]
 * @property {any} [value] Starting value.
 * @property {string|string[]} [key] Keyboard shortcut.
 * @property {boolean} [remember] `false` keeps it out of saved values and share links.
 * @property {Item[]} [items] A menu's controls.
 */

/**
 * @typedef {object} ToybarOptions
 * @property {string} [name]
 * @property {string} [hint] First-time instruction. `**bold**` marks the verb.
 * @property {string[]} [help] Lines for the "How to play" card.
 * @property {HTMLCanvasElement} [backdrop] The scene's canvas.
 * @property {Item[]} [items]
 * @property {"frame"|"pills"|"tuck"|"edge"|"mono"} [style]
 * @property {"auto"|"light"|"dark"} [tone]
 * @property {boolean} [stripes]
 * @property {"bottom"|"top"|"left"|"right"} [position]
 * @property {"small"|"medium"|"large"} [size]
 * @property {"round"|"soft"} [roundness]
 * @property {"auto"|"bar"|"sheet"} [layout]
 * @property {number} [autoHide] Milliseconds before the bar hides while the toy plays. 0 never.
 * @property {("home"|"capture"|"sound"|"help"|"fullscreen"|"share")[]} [system]
 * @property {{ accent?: string, accentInk?: string }} [theme]
 * @property {boolean} [remember] Keep choices between visits.
 * @property {boolean} [readAddress] Let a link set controls, like `?weather=storm`.
 */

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
    return (items ?? []).flatMap((item) => (item.type === "menu" ? flatItems(item.items) : [item]));
}
