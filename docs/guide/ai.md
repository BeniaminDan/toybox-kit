# Using it with AI tools

This documentation is also published as plain text for language models:

- [`llms.txt`](/llms.txt): an index of every page.
- [`llms-full.txt`](/llms-full.txt): all of it in one file.

Every page is also there as Markdown: add `.md` to its address.

The kit's options carry JSDoc types, so editors and assistants see every option with its description. [`AGENTS.md`](https://github.com/BeniaminDan/toybox-kit/blob/main/AGENTS.md) in the repository holds the rules for building toys with it.

## The whole kit in one place

```js
import { createToybar, registerControl } from "./vendor/toybar/index.js"; // before the canvas is made

const bar = createToybar(host, {
    name, hint, help, backdrop, items,
    style: "frame", tone: "auto", position: "bottom", size: "medium", layout: "auto",
    system: ["home", "capture", "sound", "help", "fullscreen", "share"],
    remember: true, readAddress: true,
});

bar.on(id, fn); bar.off(id, fn);       // also "change", "action", "sound", "capture"
bar.get(id); bar.state(); bar.set(id, value);
bar.hint(text); bar.toast(text);
await bar.capture({ save: false });    // { blob, width, height, warnings }
bar.update(options); bar.destroy();
```
