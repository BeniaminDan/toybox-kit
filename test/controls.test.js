import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { wheelColour } from "../src/controls/colour-wheel.js";
import { arcPath } from "../src/controls/knob.js";
import { controlFor, registerControl } from "../src/controls/registry.js";
import { squigglePath } from "../src/controls/slider.js";

const TYPES = ["action", "choice", "colour", "hold", "knob", "readout", "slider", "stepper", "swatches", "toggle", "xy"];

test("every built-in control is registered", () => {
    for (const type of TYPES) assert.equal(typeof controlFor(type), "function", type);
    assert.equal(controlFor("nope"), undefined);
});

test("a toy can add or replace a control", () => {
    const dice = () => ({ el: null, show() {} });
    registerControl("dice", dice);
    assert.equal(controlFor("dice"), dice);
});

test("the wheel's middle cancels, and angle picks the hue", () => {
    assert.equal(wheelColour(10, 10, 80), null);
    assert.equal(Math.round(wheelColour(0, -60, 80).hue), 0);
    assert.equal(Math.round(wheelColour(60, 0, 80).hue), 90);
    assert.ok(wheelColour(0, -90, 80).lightness > wheelColour(0, -40, 80).lightness, "further out is lighter");
});

test("knob arcs are empty at the start and use the long way round past half", () => {
    assert.equal(arcPath(-2.36, -2.36, 16), "");
    assert.match(arcPath(-2.36, 2.36, 16), / 0 1 1 /);
    assert.match(arcPath(-2.36, 0, 16), / 0 0 1 /);
});

test("the squiggle starts and ends on the middle line", () => {
    const d = squigglePath(60, 0.5);
    assert.ok(d.startsWith("M0 10"));
    assert.ok(d.trim().endsWith(" 10.00"));
});

test("every class the code uses has a style", () => {
    const css = readFileSync(new URL("../src/toybar.css", import.meta.url), "utf8");
    for (const name of ["bar", "panel", "modes", "thumb", "hold", "switch", "chip", "slider", "dial", "stepper", "orb-frame", "wheel", "xy-pad", "xy-big", "readout", "hint-pill", "popover", "sheet", "cover", "tuck-button", "on-light", "compact", "idle", "flat"]) {
        assert.match(css, new RegExp(`\\.${name}\\b`), name);
    }
});
