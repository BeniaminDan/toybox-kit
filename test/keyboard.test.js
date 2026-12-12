import assert from "node:assert/strict";
import test from "node:test";
import { keyAction, keyHints } from "../src/keyboard.js";

const items = [
    { type: "choice", id: "weather", label: "Weather", options: [{ value: "still" }, { value: "rain" }, { value: "storm" }] },
    { type: "toggle", id: "flicker", label: "Flicker", key: "k" },
    { type: "action", id: "calm", label: "Calm", key: "C" },
];
const system = ["sound", "help", "fullscreen"];

test("number keys pick modes", () => {
    assert.deepEqual(keyAction("2", items, system), { kind: "choose", id: "weather", value: "rain" });
    assert.equal(keyAction("5", items, system), null);
});

test("built-in keys only work when the button is there", () => {
    assert.deepEqual(keyAction("M", items, system), { kind: "system", name: "sound" });
    assert.equal(keyAction("m", items, ["help"]), null);
    assert.deepEqual(keyAction("?", items, system), { kind: "system", name: "help" });
    assert.equal(keyAction("p", items, system), null);
    assert.deepEqual(keyAction("P", items, ["capture"]), { kind: "system", name: "capture" });
});

test("a toy's own keys flip toggles and press buttons", () => {
    assert.deepEqual(keyAction("k", items, system), { kind: "toggle", id: "flicker" });
    assert.deepEqual(keyAction("c", items, system), { kind: "fire", id: "calm" });
    assert.equal(keyAction("x", items, system), null);
});

test("the help card lists every key", () => {
    const hints = keyHints(items, system);
    assert.deepEqual(hints[0], { keys: ["1", "3"], range: true, text: "weather" });
    assert.ok(hints.some((h) => h.keys[0] === "K" && h.text === "Flicker"));
    assert.equal(hints.at(-1).keys[0], "Esc");
});

test("options with their own keys keep them, and numbers skip them", () => {
    const sand = [
        { type: "swatches", id: "colour", colours: [{ value: "rainbow", label: "Rainbow", key: ["0", "r"] }, "#f2c14e", "#f78154"] },
        { type: "action", id: "empty", label: "Empty", key: ["Backspace", "Delete"] },
    ];
    assert.deepEqual(keyAction("R", sand, []), { kind: "choose", id: "colour", value: "rainbow" });
    assert.deepEqual(keyAction("0", sand, []), { kind: "choose", id: "colour", value: "rainbow" });
    assert.deepEqual(keyAction("1", sand, []), { kind: "choose", id: "colour", value: "#f2c14e" });
    assert.equal(keyAction("3", sand, []), null);
    assert.deepEqual(keyAction("Delete", sand, []), { kind: "fire", id: "empty" });

    const hints = keyHints(sand, []);
    assert.deepEqual(hints.slice(0, 3), [
        { keys: ["1", "2"], range: true, text: "colour" },
        { keys: ["0", "R"], text: "rainbow" },
        { keys: ["Backspace", "Delete"], text: "Empty" },
    ]);
});
