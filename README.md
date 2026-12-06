<div align="center">

# Toybox kit

The shared toolbar for the toys at [beniamindan.com/playground](https://beniamindan.com/playground).

</div>

Every toy gets the same bar in the same look as the site: round pills, the striped shadow, Sora and little `//` labels. A toy lists its controls and listens for changes. The kit does the rest: the layout, the phone sheet, the help card, sound on and off, full screen, share links and remembering choices.

On a dark scene the bar uses the site's dark-band colours, on a light scene the white ones. It checks what's behind each piece by itself.

## Use it in a toy

Install a tagged version and copy `src/` in next to the toy when its image is built, so the toy still only loads files from its own address:

```sh
npm install github:BeniaminDan/toybox-kit#v0.1.0
```

```dockerfile
COPY node_modules/toybox-kit/src/ public/vendor/toybar/
```

```js
import { createToybar } from "./vendor/toybar/index.js";

const bar = createToybar(document.body, {
    name: "Ripples",
    hint: "Tap to **drop a pebble**",
    help: ["Tap the water to drop a pebble."],
    backdrop: canvas,
    remember: true,
    items: [
        { type: "choice", id: "weather", options: ["Still", "Rain", "Storm"] },
        { type: "knob", id: "wave", label: "Wave", min: 20, max: 100, value: 60 },
        { type: "hold", id: "clear", label: "Clear" },
    ],
});

bar.on("weather", (weather) => pond.setWeather(weather));
bar.on("clear", () => pond.clear());
```

## Controls

| Type | What it's for | Extras |
| --- | --- | --- |
| `choice` | One of a few modes. Number keys pick them too. | `options`, each a word or `{ value, label, icon }` |
| `toggle` | On or off. | `variant: "chip"` for a quieter one |
| `action` | A one-off button like Undo. | `variant: "ghost"` or `"solid"`, `icon` |
| `hold` | Something that can't be undone, like Clear. Fills up while held. | `duration` |
| `slider` | A smooth amount. | `min`, `max`, `step`, `variant: "squiggle"`, `showValue` |
| `knob` | A smooth amount you turn. | `min`, `max`, `step`, `detents` to snap with a tick |
| `stepper` | A small whole number. | `min`, `max`, `step` |
| `colour` | Any colour. Tap for a palette, hold and drag for a colour wheel. | `colours`, `showLabel` |
| `swatches` | One of a few fixed colours. | `colours` |
| `xy` | Two values from 0 to 1 at once. | `xLabel`, `yLabel` |
| `readout` | Text the toy updates, like a score. | `format`, `variant: "tag"` |
| `menu` | Tucks other controls into a pop-up. | `items`, `label`, `icon` |
| `sep` | A thin line between groups. | |

Every control can have `id`, `label`, `value`, `key` (a keyboard shortcut) and `remember: false`.

## Options

| Option | Values |
| --- | --- |
| `style` | `"frame"` (default), `"pills"`, `"tuck"`, `"edge"`, `"mono"` |
| `tone` | `"auto"` (default, needs `backdrop`), `"light"`, `"dark"` |
| `stripes` | `true` (default) or `false` |
| `position` | `"bottom"` (default), `"top"`, `"left"`, `"right"` |
| `size` | `"small"`, `"medium"` (default), `"large"` |
| `roundness` | `"round"` (default) or `"soft"` |
| `layout` | `"auto"` (a bar while it fits, a sheet when it doesn't), `"bar"`, `"sheet"` |
| `autoHide` | Milliseconds before the bar hides while the toy plays. `0` never. |
| `system` | Any of `"home"`, `"sound"`, `"help"`, `"fullscreen"`, `"share"` |
| `theme` | `{ accent, accentInk }` to colour the small details |
| `remember` | Keep choices between visits. |
| `readAddress` | Let a link set controls, like `?weather=storm`. |

The bar returned by `createToybar` has `on`, `off`, `get`, `set`, `state`, `hint`, `toast`, `update` and `destroy`.

## Make it yours

Restyle any piece from the toy's own stylesheet:

```css
.toybar::part(thumb) {
    background: #f78154;
}
```

Or add a new kind of control. It gets the same look, saving and phone sheet:

```js
import { registerControl } from "./vendor/toybar/index.js";

registerControl("dice", (item, api) => {
    const button = document.createElement("button");
    button.addEventListener("click", () => api.set(1 + Math.floor(Math.random() * 6)));
    return { el: button, show: (value) => (button.textContent = `Dice ${value}`) };
});
```

## Run it on your computer

You need [Node.js](https://nodejs.org). No build step, no dependencies.

```sh
npm start   # then open http://localhost:3000/demo/
npm test
```

## License

[MIT](LICENSE). The Sora font is under the [SIL Open Font License](src/fonts/OFL.txt).
