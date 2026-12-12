import { cpSync, readdirSync, rmSync } from "node:fs";
import { pathToFileURL } from "node:url";

// Toys only load files from their own address, so canvas-hires ships inside src/.
// Pass a path to copy from a local checkout instead of node_modules.
const from = process.argv[2] ? pathToFileURL(`${process.argv[2].replace(/[\\/]*$/, "")}/`) : new URL("../node_modules/canvas-hires/", import.meta.url);
const to = new URL("../src/vendor/canvas-hires/", import.meta.url);

for (const name of readdirSync(to)) rmSync(new URL(name, to), { recursive: true, force: true });
cpSync(new URL("src/", from), to, { recursive: true });
cpSync(new URL("LICENSE", from), new URL("LICENSE", to));
