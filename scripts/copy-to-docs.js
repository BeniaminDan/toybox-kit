// Copies the kit and its examples into the docs site, so every toy there runs the real code.
import { cpSync, rmSync } from "node:fs";

for (const folder of ["src", "examples"]) {
    rmSync(`docs/public/${folder}`, { recursive: true, force: true });
    cpSync(folder, `docs/public/${folder}`, { recursive: true });
}
