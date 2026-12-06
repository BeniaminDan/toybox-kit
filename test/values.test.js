import assert from "node:assert/strict";
import test from "node:test";
import { clamp, snap } from "../src/values.js";

test("clamp keeps a number inside its range", () => {
    assert.equal(clamp(5, 0, 10), 5);
    assert.equal(clamp(-1, 0, 10), 0);
    assert.equal(clamp(11, 0, 10), 10);
});

test("snap rounds to the step, counted from the minimum", () => {
    assert.equal(snap(7, { min: 1, max: 20, step: 3 }), 7);
    assert.equal(snap(8.4, { min: 1, max: 20, step: 3 }), 7);
    assert.equal(snap(0.1 + 0.2, { min: 0, max: 1, step: 0.1 }), 0.3);
});

test("snap lands on detents and stays in range", () => {
    assert.equal(snap(52, { min: 0, max: 100, detents: 5 }), 50);
    assert.equal(snap(130, { min: 0, max: 100, detents: 5 }), 100);
    assert.equal(snap(3.4, { min: 1, max: 6, detents: 6 }), 3);
});
