import assert from "node:assert/strict";
import test from "node:test";
import { accentFixes, averageColour, isLightScene } from "../src/tone.js";

test("a piece needs a clear change before it switches version", () => {
    assert.equal(isLightScene(false, 0.55), false);
    assert.equal(isLightScene(false, 0.65), true);
    assert.equal(isLightScene(true, 0.5), true);
    assert.equal(isLightScene(true, 0.4), false);
});

test("pale highlights swap to ink on white, dark ones to white on dark", () => {
    assert.equal(accentFixes("#f4efe6")["--tb-accent-light"], "#030712");
    assert.equal(accentFixes("#030712")["--tb-accent-dark"], "#fff");
    const coral = accentFixes("#f78154");
    assert.equal(coral["--tb-accent-light"], null);
    assert.equal(coral["--tb-accent-dark"], null);
    assert.deepEqual(accentFixes(undefined), {});
});

test("see-through pixels don't count towards the average", () => {
    const bytes = [255, 255, 255, 255, 0, 0, 0, 0, 100, 100, 100, 255];
    assert.deepEqual(averageColour(bytes), [177.5, 177.5, 177.5]);
    assert.equal(averageColour([0, 0, 0, 0]), null);
});
