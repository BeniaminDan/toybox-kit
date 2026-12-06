import assert from "node:assert/strict";
import test from "node:test";
import { shareUrl } from "../src/share.js";

test("a share link carries settings but not scores, buttons or forgotten values", () => {
    const items = [
        { type: "choice", id: "weather", options: ["rain", "storm"] },
        { type: "xy", id: "sun" },
        { type: "readout", id: "score" },
        { type: "action", id: "calm" },
        { type: "toggle", id: "lights", remember: false },
    ];
    const state = { weather: "storm", sun: [0.25, 0.5], score: 12, lights: true };
    assert.equal(shareUrl("https://ripples.beniamindan.com/", items, state), "https://ripples.beniamindan.com/?weather=storm&sun=0.25%2C0.50");
});
