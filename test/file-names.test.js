import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import test from "node:test";

// uBlock Origin and AdGuard lists block these names on github.io and pages.dev, which takes the whole bar down.
const BLOCKED = ["fullscreen.js"];

test("no file in src has a name ad blockers block", () => {
    const names = readdirSync(new URL("../src/", import.meta.url), { recursive: true }).map((path) => path.split(/[\\/]/).pop());
    for (const name of BLOCKED) assert.ok(!names.includes(name), `src has ${name}`);
});
