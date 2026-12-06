import assert from "node:assert/strict";
import test from "node:test";
import { defaultValue, fromText, hasValue, isValid, readSaved, startValue, toText, worthSaving, writeSaved } from "../src/state.js";

const weather = { type: "choice", id: "weather", options: [{ value: "rain", label: "Rain" }, { value: "storm", label: "Storm" }] };
const balls = { type: "stepper", id: "balls", min: 3, max: 7, value: 5 };
const sun = { type: "xy", id: "sun" };
const ink = { type: "colour", id: "ink" };

test("buttons hold no value", () => {
    assert.equal(hasValue({ type: "action", id: "undo" }), false);
    assert.equal(hasValue({ type: "hold", id: "clear" }), false);
    assert.equal(hasValue(balls), true);
});

test("each control has a sensible default", () => {
    assert.equal(defaultValue(weather), "rain");
    assert.equal(defaultValue(balls), 5);
    assert.equal(defaultValue({ type: "slider", id: "s", min: 20 }), 20);
    assert.equal(defaultValue({ type: "toggle", id: "t" }), false);
    assert.deepEqual(defaultValue(sun), [0.5, 0.5]);
    assert.equal(defaultValue({ type: "choice", id: "c", options: ["Still", "Rain"] }), "Still");
});

test("values outside what a control allows are refused", () => {
    assert.ok(isValid(balls, 7));
    assert.equal(isValid(balls, 9), false);
    assert.equal(isValid(balls, Number.NaN), false);
    assert.equal(isValid(weather, "snow"), false);
    assert.equal(isValid(sun, [0.2, 1.4]), false);
    assert.equal(isValid(ink, "red"), false);
});

test("values survive a trip through a link", () => {
    assert.equal(fromText(balls, toText(6)), 6);
    assert.deepEqual(fromText(sun, toText([0.25, 0.5])), [0.25, 0.5]);
    assert.equal(fromText({ type: "toggle", id: "t" }, toText(true)), true);
    assert.equal(fromText(weather, "storm"), "storm");
});

test("a link beats saved values, and broken ones fall back", () => {
    assert.equal(startValue(balls, { balls: 4 }, { balls: "6" }), 6);
    assert.equal(startValue(balls, { balls: 4 }, { balls: "60" }), 4);
    assert.equal(startValue(balls, { balls: 40 }, {}), 5);
});

test("only values worth keeping are saved", () => {
    const items = [balls, { type: "readout", id: "score" }, { type: "toggle", id: "lights", remember: false }, { type: "hold", id: "clear" }];
    const saved = worthSaving(items, { balls: 6, score: 12, lights: true, sound: true });
    assert.deepEqual(saved, { balls: 6, sound: true });
});

test("saving and reading cope with missing or broken storage", () => {
    const memory = new Map();
    const storage = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) };
    writeSaved(storage, "toy", { balls: 6 });
    assert.deepEqual(readSaved(storage, "toy"), { balls: 6 });

    memory.set("toy", "{not json");
    assert.deepEqual(readSaved(storage, "toy"), {});
    assert.deepEqual(readSaved(null, "toy"), {});
    const full = { setItem: () => { throw new Error("full"); } };
    assert.doesNotThrow(() => writeSaved(full, "toy", {}));
});

test("swatches can be plain colours or labelled patterns", () => {
    const item = { type: "swatches", id: "colour", colours: [{ value: "rainbow", label: "Rainbow", paint: "conic-gradient(red, blue)" }, "#f2c14e"] };
    assert.equal(defaultValue(item), "rainbow");
    assert.ok(isValid(item, "#f2c14e"));
    assert.equal(isValid(item, "#000000"), false);
});
