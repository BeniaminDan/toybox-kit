import { cpSync, rmSync } from "node:fs";

// Toys only load files from their own address, so canvas-hires ships inside src/.
const from = new URL("../node_modules/canvas-hires/", import.meta.url);
const to = new URL("../src/vendor/canvas-hires/", import.meta.url);

rmSync(to, { recursive: true, force: true });
cpSync(new URL("src/", from), to, { recursive: true });
cpSync(new URL("LICENSE", from), new URL("LICENSE", to));
