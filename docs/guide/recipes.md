# Recipes

## A control of your own

A new type gets the same look, saving, share links and phone sheet as the built-in ones:

```js
import { registerControl } from "./vendor/toybar/index.js";

registerControl("dice", (item, api) => {
    const button = document.createElement("button");
    button.addEventListener("click", () => api.set(1 + Math.floor(Math.random() * 6)));
    return { el: button, show: (value) => (button.textContent = `Dice ${value}`) };
});

createToybar(stage, { items: [{ type: "dice", id: "roll", value: 1 }] });
```

`make(item, api)` returns `{ el, show(value) }`. Call `api.set(value)` when the person changes it.

## Share a setup

With `"share"` in `system` and `readAddress: true`, the share button shares a link with every remembered value, and opening it sets them again:

```js
createToybar(stage, { readAddress: true, system: ["share", "help"], items });
// https://example.com/loom?weave=satin&threads=48
```

The toy's own query and hash are kept. Leave a control out with `remember: false`.

## Restyle from the bar

A choice can change the bar itself:

```js
bar.on("layout", (style) => bar.update({ style }));
```

## A sound the bar can mute

With `"sound"` in `system`, the bar shows a speaker and the <kbd>M</kbd> key flips it. Read it before you play:

```js
if (bar.state().sound) chime();
```

Fireflies plays a chime this way.

## Keys

Number keys pick the first `choice` or `swatches`. The built-in keys are <kbd>M</kbd> sound, <kbd>F</kbd> full screen, <kbd>P</kbd> picture, <kbd>?</kbd> help and <kbd>Esc</kbd> to close menus. Give any toggle or action its own with `key`:

```js
{ type: "action", id: "again", label: "New swing", key: "n" }
```

## A link home

The home pill links to the playground. Point it somewhere else:

```js
createToybar(stage, { home: { href: "/", label: "Back" } });
```

It hides itself when the toy is shown inside another page.
