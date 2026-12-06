import assert from "node:assert/strict";
import test from "node:test";
import { brightness, hexToHsl, hexToRgb, hslToHex, isHex, rgbToHex } from "../src/colour.js";

test("hex and rgb convert both ways", () => {
    assert.deepEqual(hexToRgb("#f78154"), [247, 129, 84]);
    assert.equal(rgbToHex(247, 129, 84), "#f78154");
});

test("hsl round-trips through hex for the shared palette", () => {
    for (const hex of ["#f2c14e", "#f78154", "#b4436c", "#3e7cb1", "#4d9078", "#7fb069", "#f4efe6"]) {
        assert.equal(hslToHex(...hexToHsl(hex)), hex);
    }
});

test("greys have no saturation", () => {
    assert.deepEqual(hexToHsl("#808080").slice(0, 2), [0, 0]);
});

test("brightness runs from black to white", () => {
    assert.equal(brightness(0, 0, 0), 0);
    assert.equal(brightness(255, 255, 255), 1);
    assert.ok(brightness(...hexToRgb("#f4efe6")) > brightness(...hexToRgb("#030712")));
});

test("isHex only accepts six-digit colours", () => {
    assert.ok(isHex("#A0b1c2"));
    for (const bad of ["#abc", "a0b1c2", "#a0b1c2ff", 42, null]) assert.equal(isHex(bad), false);
});
