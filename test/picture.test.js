import assert from "node:assert/strict";
import test from "node:test";
import { fileName, pictureScale } from "../src/picture.js";

test("pictures come out about 8K on the long side", () => {
    assert.equal(pictureScale(1920, 1080), 4);
    assert.equal(pictureScale(3840, 2160), 2);
    assert.equal(pictureScale(9000, 100), 1);
    assert.equal(pictureScale(3, 2), 16);
    assert.equal(pictureScale(0, 0), 16);
});

test("picture files are named after the toy and their size", () => {
    assert.equal(fileName("Night Pond!", 7680, 4320), "night-pond-7680x4320.png");
    assert.equal(fileName("", 10, 10), "toy-10x10.png");
});
