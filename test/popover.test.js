import assert from "node:assert/strict";
import test from "node:test";
import { popoverSpot } from "../src/popover.js";

const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });
const host = rect(0, 0, 800, 500);
const box = { width: 200, height: 120 };

test("a popover sits above a bottom bar, centred on its button", () => {
    assert.deepEqual(popoverSpot(rect(380, 440, 40, 30), box, host, "bottom"), { left: 300, top: 310 });
});

test("a popover sits below a top bar and beside a side bar", () => {
    assert.equal(popoverSpot(rect(380, 20, 40, 30), box, host, "top").top, 60);
    assert.equal(popoverSpot(rect(20, 200, 40, 30), box, host, "left").left, 70);
    assert.equal(popoverSpot(rect(740, 200, 40, 30), box, host, "right").left, 530);
});

test("a popover never leaves the toy", () => {
    const spot = popoverSpot(rect(5, 440, 40, 30), box, host, "bottom");
    assert.equal(spot.left, 8);
    const tight = popoverSpot(rect(380, 60, 40, 30), box, host, "bottom");
    assert.equal(tight.top, 8);
});
