<div align="center">

# Toybox kit

The shared toolbar for the toys at [beniamindan.com/playground](https://beniamindan.com/playground).

**[Documentation and live examples](https://beniamindan.github.io/toybox-kit/)**

</div>

Every toy gets the same bar in the same look as the site: round pills, the striped shadow, Sora and little `//` labels. A toy lists its controls and listens for changes. The kit does the rest: the layout, the phone sheet, the help card, sound on and off, full screen, share links and remembering choices.

On a dark scene the bar uses the site's dark-band colours, on a light scene the white ones. It checks what's behind each piece by itself.

The camera button saves a picture of the scene at about 8K, drawn again at that size with [canvas-hires](https://github.com/BeniaminDan/canvas-hires) rather than enlarged.

## Use it in a toy

```sh
npm install toybox-kit
```

Or straight from GitHub, the latest release or a tagged one:

```sh
npm install github:BeniaminDan/toybox-kit#semver:^0.2
npm install github:BeniaminDan/toybox-kit#v0.2.0
```

Copy `src/` in next to the toy when its image is built, so the toy still only loads files from its own address:

```dockerfile
COPY node_modules/toybox-kit/src/ public/vendor/toybar/
```

Import the kit before the toy makes its canvas, so pictures can be drawn at full size:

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
| `system` | Any of `"home"`, `"capture"`, `"sound"`, `"help"`, `"fullscreen"`, `"share"` |
| `theme` | `{ accent, accentInk }` to colour the small details |
| `remember` | Keep choices between visits. |
| `readAddress` | Let a link set controls, like `?weather=storm`. |

## The bar

| Method | What it does |
| --- | --- |
| `on(id, fn)`, `off(id, fn)` | Listen to one control, or to `"change"`, `"action"`, `"sound"` and `"capture"`. |
| `get(id)`, `state()` | Read one value, or a copy of all of them. |
| `set(id, value)` | Set a value from the toy, like a score. Ignored if it doesn't fit the control. |
| `hint(text)`, `toast(text)` | Change the hint, or show a short message. |
| `capture(options)` | Save a picture, as the camera button does. Takes any [canvas-hires option](https://beniamindan.github.io/canvas-hires/api), plus `canvas` and `save: false` to keep the PNG instead of downloading it. Resolves to `{ blob, width, height, warnings }`. |
| `update(options)` | Change any option and redraw the bar. |
| `destroy()` | Remove the bar and everything it listens to. |

## Pictures

The picture comes from `backdrop`, or the biggest canvas on the page. Anything the toy draws straight into that canvas comes out sharp. A scene built from canvases the toy sized to the screen, or that feeds on its last frame, comes out at screen sharpness in those parts, and the toast says so.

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

You need [Node.js](https://nodejs.org). No build step. canvas-hires is copied into `src/vendor/`, so toys need nothing else.

```sh
npm start          # then open http://localhost:3000/examples/
npm test
npm run docs:dev   # the documentation site
npm run vendor     # copy canvas-hires into src/vendor after updating it
```

`/stress/` is a page that tries hard to break the bar and the pictures: hostile labels, broken links and saved values, endless updates, lost WebGL contexts, pictures cut off halfway. Run it after any change.

## Release

Bump `version` in `package.json`, merge, then publish a GitHub release tagged `v` plus that version. The publish workflow puts it on npm and the docs redeploy from `main`.

## License

[MIT](LICENSE). The Sora font is under the [SIL Open Font License](src/fonts/OFL.txt). canvas-hires is [MIT](src/vendor/canvas-hires/LICENSE).
