import assert from "node:assert/strict";
import test from "node:test";
import { flatItems, normalise } from "../src/options.js";

test("defaults fill in what a toy leaves out", () => {
    const config = normalise({ name: "Ripples" });
    assert.equal(config.style, "frame");
    assert.equal(config.tone, "auto");
    assert.equal(config.stripes, true);
    assert.deepEqual(config.system, ["home", "capture", "sound", "help", "fullscreen"]);
    assert.equal(config.home.href, "https://beniamindan.com/playground");
});

test("a toy's own choices win, and the home link merges", () => {
    const config = normalise({ style: "tuck", home: { label: "Home" }, theme: { accent: "#f78154" } });
    assert.equal(config.style, "tuck");
    assert.equal(config.home.label, "Home");
    assert.equal(config.home.hideWhenFramed, true);
    assert.equal(config.theme.accent, "#f78154");
});

test("menus flatten into their controls", () => {
    const items = [{ type: "choice", id: "a" }, { type: "menu", items: [{ type: "toggle", id: "b" }, { type: "menu", items: [{ type: "slider", id: "c" }] }] }];
    assert.deepEqual(flatItems(items).map((item) => item.id), ["a", "b", "c"]);
});
