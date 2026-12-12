const EVIL = `<img src=x onerror="window.__xss=1">"'&<script>window.__xss=1</script>`;

const ALL_TYPES = [
    { type: "choice", id: "mode", label: "Mode", options: ["A", "B", { value: 3, label: "Three" }] },
    { type: "toggle", id: "on", label: "On", key: "o" },
    { type: "action", id: "undo", label: "Undo", icon: "undo" },
    { type: "hold", id: "clear", label: "Clear", duration: 50 },
    { type: "slider", id: "s", label: "Slider", min: 0, max: 1, step: 0.01 },
    { type: "knob", id: "k", label: "Knob", min: -50, max: 50, detents: 5 },
    { type: "stepper", id: "n", label: "Steps", min: 0, max: 3 },
    { type: "colour", id: "c", label: "Colour" },
    { type: "swatches", id: "sw", label: "Swatches", colours: ["#ff0000", "#00ff00"] },
    { type: "xy", id: "pad", label: "Pad" },
    { type: "readout", id: "score", label: "Score" },
    { type: "sep" },
    { type: "menu", label: "More", items: [{ type: "toggle", id: "deep", label: "Deep" }] },
];

const shadowOf = (bar) => bar.element.shadowRoot;
const key = (k) => document.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));

function addressed(search, fn) {
    const before = location.href;
    history.replaceState(null, "", location.pathname + search);
    try {
        return fn();
    } finally {
        history.replaceState(null, "", before);
    }
}

export const kitCases = [
    {
        name: "Bar with no options at all",
        async run({ createToybar, host, check }) {
            const bar = createToybar(host());
            check(bar.element.isConnected, "The bar is not on the page.");
            bar.destroy();
        },
    },
    {
        name: "Every control type at once",
        async run({ createToybar, host, check }) {
            const bar = createToybar(host(), { name: "All", items: ALL_TYPES });
            const state = bar.state();
            for (const item of ALL_TYPES) {
                if (item.id && !["undo", "clear"].includes(item.id)) check(item.id in state, `No start value for ${item.id}.`);
            }
            check(state.deep === false, "A toggle inside a menu has no value.");
            bar.destroy();
        },
    },
    {
        name: "HTML in every text field is shown as text",
        async run({ createToybar, host, check, realWait }) {
            delete window.__xss;
            const items = [
                { type: "choice", id: "c", label: EVIL, options: [EVIL, { value: "b", label: EVIL }] },
                { type: "hold", id: "h", label: EVIL },
                { type: "action", id: "a", label: EVIL },
                { type: "menu", label: EVIL, items: [{ type: "toggle", id: "t", label: EVIL, key: "x" }] },
                { type: "readout", id: "r", label: EVIL },
                { type: "colour", id: "col", label: EVIL, showLabel: true },
            ];
            const bar = createToybar(host(), { name: EVIL, hint: EVIL, help: [EVIL], items, system: ["home", "help", "share", "capture"], home: { label: EVIL } });
            bar.set("r", EVIL);
            bar.hint(EVIL);
            bar.toast(EVIL);
            await realWait(100);
            const root = shadowOf(bar);
            check(!root.querySelector("img, script"), "Markup from a label became real elements.");
            check(window.__xss === undefined, "Script from a label ran.");
            bar.destroy();
        },
    },
    {
        name: "Choice and swatches with no options",
        async run({ createToybar, host, check }) {
            const bar = createToybar(host(), {
                items: [
                    { type: "choice", id: "c", options: [] },
                    { type: "swatches", id: "s", colours: [] },
                    { type: "choice", id: "missing" },
                ],
            });
            check(bar.get("c") === undefined, "An empty choice invented a value.");
            bar.destroy();
        },
    },
    {
        name: "Ids that are also names on every object",
        async run({ createToybar, host, check }) {
            const items = ["constructor", "toString", "hasOwnProperty", "__proto__", "valueOf"].map((id) => ({ type: "toggle", id, label: id }));
            const bar = createToybar(host(), { items });
            for (const { id } of items) check(bar.get(id) === false, `"${id}" starts as ${String(bar.get(id))}, not false.`);
            bar.set("toString", true);
            check(bar.get("toString") === true, `Setting "toString" didn't stick.`);
            check(Object.getPrototypeOf(bar.state()) === Object.prototype, "An id changed the state's prototype.");
            bar.destroy();
        },
    },
    {
        name: "Garbage in the address",
        async run({ createToybar, host, check }) {
            const items = [
                { type: "knob", id: "wave", min: 0, max: 10 },
                { type: "xy", id: "pad" },
                { type: "choice", id: "mode", options: [1, 2, 3] },
                { type: "toggle", id: "on" },
                { type: "colour", id: "c" },
            ];
            const search = "?wave=abc&pad=1,2,3&mode=__proto__&on=maybe&c=javascript:alert(1)&__proto__=x";
            const bar = addressed(search, () => createToybar(host(), { items, readAddress: true }));
            const s = bar.state();
            check(s.wave === 0, `wave is ${s.wave}`);
            check(Array.isArray(s.pad) && s.pad.join() === "0.5,0.5", `pad is ${s.pad}`);
            check(s.mode === 1, `mode is ${s.mode}`);
            check(s.on === false, `on is ${s.on}`);
            check(s.c === "#f4efe6", `colour is ${s.c}`);
            bar.destroy();
        },
    },
    {
        name: "Edge values in the address",
        async run({ createToybar, host, check }) {
            const items = [
                { type: "knob", id: "a", min: 0, max: 10 },
                { type: "stepper", id: "b", min: 0, max: 3 },
                { type: "xy", id: "p" },
            ];
            const bar = addressed("?a=&b=1e1&p=,", () => createToybar(host(), { items, readAddress: true }));
            const s = bar.state();
            check(s.a === 0 && !Object.is(s.a, -0), `An empty number in a link became ${s.a}, which is accepted only because Number("") is 0.`);
            check(s.b === 0, `b is ${s.b}`);
            check(s.p.join() === "0.5,0.5", `"p=," gave ${JSON.stringify(s.p)}`);
            bar.destroy();
        },
    },
    {
        name: "Broken saved values",
        async run({ createToybar, host, check }) {
            const items = [{ type: "knob", id: "wave", min: 0, max: 10, value: 5 }];
            for (const stored of ["{bad json", '"text"', "null", "[]", "5", '{"wave":"9"}', '{"wave":99}', '{"sound":"yes"}']) {
                localStorage.setItem("toybar:Saved", stored);
                const bar = createToybar(host(), { name: "Saved", items, remember: true });
                check(bar.get("wave") === 5, `With ${stored} saved, wave is ${JSON.stringify(bar.get("wave"))}`);
                check(typeof bar.get("sound") === "boolean", `With ${stored} saved, sound is ${JSON.stringify(bar.get("sound"))}`);
                bar.destroy();
            }
            localStorage.removeItem("toybar:Saved");
        },
    },
    {
        name: "Share link when the toy's own address has a query",
        async run({ createToybar, host, check }) {
            let copied = "";
            const real = navigator.clipboard?.writeText;
            Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => (copied = t) } });
            const bar = createToybar(host(), {
                url: "https://example.com/toy?lang=en#top",
                system: ["share"],
                items: [{ type: "knob", id: "wave", value: 3 }],
            });
            shadowOf(bar).querySelector(".corner.top-right .hint-pill").click();
            await Promise.resolve();
            const url = new URL(copied);
            check((copied.match(/\?/g) ?? []).length === 1, `The link has two question marks: ${copied}`);
            check(url.searchParams.get("wave") === "3", `The link loses the setting: ${copied}`);
            check(url.searchParams.get("lang") === "en", `The link loses the toy's own query: ${copied}`);
            bar.destroy();
            if (real) Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: real } });
        },
    },
    {
        name: "update() 300 times with random options",
        async run({ createToybar, host, check, realWait }) {
            const node = host();
            const bar = createToybar(node, { items: ALL_TYPES });
            const pick = (list) => list[Math.floor(Math.random() * list.length)];
            for (let i = 0; i < 300; i++) {
                bar.update({
                    style: pick(["frame", "pills", "tuck", "edge", "mono", "nonsense"]),
                    position: pick(["bottom", "top", "left", "right", "middle"]),
                    size: pick(["small", "medium", "large", "huge"]),
                    layout: pick(["auto", "bar", "sheet"]),
                    stripes: pick([true, false]),
                    tone: pick(["auto", "light", "dark"]),
                    theme: { accent: pick(["#ffffff", "#000000", "#f78154", "red", undefined]) },
                });
            }
            await realWait(50);
            check(shadowOf(bar).querySelectorAll(".bar").length === 1, "Old bars stayed behind after update().");
            check(node.querySelectorAll(".toybar").length === 1, "update() added more bars.");
            bar.destroy();
        },
    },
    {
        name: "Calls after destroy()",
        async run({ createToybar, host, check }) {
            const bar = createToybar(host(), { items: ALL_TYPES });
            bar.destroy();
            bar.destroy();
            for (const call of [
                () => bar.set("on", true),
                () => bar.get("on"),
                () => bar.hint("hi"),
                () => bar.toast("hi"),
                () => bar.update({ style: "pills" }),
            ]) {
                try {
                    call();
                } catch (error) {
                    check(false, `${call} threw ${error.message}`);
                }
            }
            check(!bar.element.isConnected, "update() after destroy() put the bar back.");
        },
    },
    {
        name: "100 bars on one page",
        async run({ createToybar, host, check, realWait }) {
            const node = host();
            const bars = [];
            for (let i = 0; i < 100; i++) bars.push(createToybar(node, { name: `Bar ${i}`, items: ALL_TYPES.slice(0, 4) }));
            await realWait(100);
            for (const bar of bars) bar.destroy();
            check(!node.querySelector(".toybar"), "A bar was left behind.");
        },
    },
    {
        name: "Hidden and zero-sized hosts",
        async run({ createToybar, host, realWait }) {
            const node = host();
            node.style.display = "none";
            const hidden = createToybar(node, { items: ALL_TYPES, backdrop: document.createElement("canvas") });
            const zero = host();
            zero.style.cssText = "position:absolute;width:0;height:0";
            const tiny = createToybar(zero, { items: ALL_TYPES });
            await realWait(600);
            node.style.display = "";
            zero.style.cssText = "position:absolute;inset:0";
            await realWait(100);
            hidden.destroy();
            tiny.destroy();
        },
    },
    {
        name: "1000 random key presses",
        async run({ createToybar, host, check, errors }) {
            const node = host();
            const bar = createToybar(node, { items: ALL_TYPES, system: ["sound", "help", "fullscreen"] });
            node.dispatchEvent(new PointerEvent("pointerenter"));
            const keys = ["1", "2", "3", "9", "0", "o", "m", "?", "Escape", "Enter", " ", "ArrowUp", "Tab", "a", "é", "Dead", "F1"];
            for (let i = 0; i < 1000; i++) key(keys[Math.floor(Math.random() * keys.length)]);
            key("Escape");
            key("Escape");
            check(document.fullscreenElement === null, "Keys left the page in full screen.");
            bar.destroy();
            const real = errors.filter((e) => !/fullscreen|Permissions check failed/i.test(e));
            errors.length = 0;
            errors.push(...real);
        },
    },
    {
        name: "Strange values for hint() and set()",
        async run({ createToybar, host, check }) {
            const bar = createToybar(host(), { items: ALL_TYPES });
            for (const value of [null, undefined, 0, 42, {}, [], "", "**", "****"]) bar.hint(value);
            const odd = [NaN, Infinity, -Infinity, null, undefined, {}, [], "1", "#zzzzzz", [NaN, 0], [0.5]];
            for (const id of ["mode", "on", "s", "k", "n", "c", "sw", "pad"]) {
                const before = bar.get(id);
                for (const value of odd) bar.set(id, value);
                check(Object.is(bar.get(id), before), `${id} took a bad value: ${JSON.stringify(bar.get(id))}`);
            }
            bar.set("score", { toString: () => "object score" });
            bar.set("nobody", 5);
            bar.destroy();
        },
    },
    {
        name: "A control that throws while it is built",
        async run({ createToybar, registerControl, host, check, errors }) {
            registerControl("broken", () => {
                throw new Error("broken control");
            });
            let bar = null;
            try {
                bar = createToybar(host(), { items: [{ type: "toggle", id: "fine" }, { type: "broken", id: "b" }] });
            } catch (error) {
                check(false, `One bad control took the whole bar down: ${error.message}`);
            }
            check(errors.some((e) => e.includes("broken control")), "The broken control failed silently.");
            errors.length = 0;
            check(bar?.element.shadowRoot.querySelector(".bar [aria-pressed]") !== null, "The good control is missing.");
            bar?.destroy();
        },
    },
    {
        name: "A listener that throws doesn't stop the others",
        async run({ createToybar, host, check, errors }) {
            const bar = createToybar(host(), { items: [{ type: "toggle", id: "on" }] });
            let second = false;
            bar.on("on", () => {
                throw new Error("listener boom");
            });
            bar.on("on", () => (second = true));
            bar.set("on", true);
            check(second, "The second listener never ran.");
            const expected = errors.filter((e) => e.includes("listener boom")).length;
            check(expected === 1, `The thrown error was reported ${expected} times.`);
            errors.length = 0;
            bar.off("nothing", () => {});
            bar.destroy();
        },
    },
    {
        name: "Hold with no label",
        async run({ createToybar, host, check }) {
            const bar = createToybar(host(), { items: [{ type: "hold", id: "wipe" }], system: ["help"] });
            const text = shadowOf(bar).textContent + shadowOf(bar).querySelector(".hold")?.getAttribute("aria-label");
            check(!/undefined/.test(text), `"undefined" shows on the page: ${text.match(/.{0,20}undefined.{0,10}/)?.[0]}`);
            bar.destroy();
        },
    },
    {
        name: "Menus inside menus, and empty menus",
        async run({ createToybar, host, check }) {
            const bar = createToybar(host(), {
                items: [
                    { type: "menu", label: "Outer", items: [{ type: "menu", label: "Inner", items: [{ type: "toggle", id: "deep" }] }] },
                    { type: "menu", label: "Empty", items: [] },
                    { type: "menu", label: "None" },
                ],
            });
            check(bar.get("deep") === false, "A toggle two menus deep has no value.");
            bar.destroy();
        },
    },
    {
        name: "Same id on two controls",
        async run({ createToybar, host, check }) {
            const bar = createToybar(host(), {
                items: [
                    { type: "knob", id: "x", min: 0, max: 10, value: 7 },
                    { type: "toggle", id: "x" },
                ],
            });
            check(typeof bar.get("x") === "number", "The second control with the same id changed the first one's value type.");
            bar.set("x", true);
            bar.destroy();
        },
    },
];
