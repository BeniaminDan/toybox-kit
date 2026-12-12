import assert from "node:assert/strict";
import test from "node:test";
import { flatItems } from "../src/options.js";
import { shareUrl } from "../src/share.js";
import { defaultValue, isValid, readSaved, startValue, worthSaving } from "../src/state.js";

test("choices with no options don't crash", () => {
    assert.equal(defaultValue({ type: "choice", id: "c", options: [] }), undefined);
    assert.equal(defaultValue({ type: "swatches", id: "s" }), undefined);
    assert.equal(isValid({ type: "choice", id: "c" }, "x"), false);
});

test("empty numbers in a link fall back to the default", () => {
    const knob = { type: "knob", id: "k", min: 0, max: 10, value: 5 };
    assert.equal(startValue(knob, {}, { k: "" }), 5);
    assert.deepEqual(startValue({ type: "xy", id: "p" }, {}, { p: "," }), [0.5, 0.5]);
});

test("ids that every object has are ordinary ids", () => {
    const item = { type: "toggle", id: "constructor" };
    assert.equal(startValue(item, {}, {}), false);
    const saved = worthSaving([{ type: "toggle", id: "__proto__" }], { ["__proto__"]: true });
    assert.equal(Object.getPrototypeOf(saved), Object.prototype);
    assert.equal(Object.hasOwn(saved, "__proto__"), true);
});

test("saved values that aren't an object are ignored", () => {
    for (const stored of ["5", "[]", '"text"', "null"]) {
        assert.deepEqual(readSaved({ getItem: () => stored }, "k"), {});
    }
});

test("a share link keeps the toy's own query and hash", () => {
    const url = shareUrl("https://example.com/toy?lang=en#top", [{ type: "knob", id: "wave" }], { wave: 3 });
    assert.equal(url, "https://example.com/toy?lang=en&wave=3#top");
});

test("menus without items are empty, not broken", () => {
    assert.deepEqual(flatItems([{ type: "menu" }, { type: "toggle", id: "t" }]), [{ type: "toggle", id: "t" }]);
});
