# Getting started

The kit is plain ES modules with no build step. A toy copies `src/` next to itself and imports it, so it only ever loads files from its own address.

## Install

```sh
npm install toybox-kit
```

Or straight from GitHub, the latest release or a tagged one:

```sh
npm install github:BeniaminDan/toybox-kit#semver:^0.2
npm install github:BeniaminDan/toybox-kit#v0.2.0
```

Then copy `src/` in when the toy's image is built:

```dockerfile
COPY node_modules/toybox-kit/src/ public/vendor/toybar/
```

## Your first bar

Import the kit **before** the toy makes its canvas. The kit installs [canvas-hires](https://github.com/BeniaminDan/canvas-hires) as it loads, and canvas-hires has to see the canvas being made to draw it again at full size.

```js
import { createToybar } from "./vendor/toybar/index.js";

const canvas = document.querySelector("canvas");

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

That is the whole toolbar. The bar gives you:

- the controls laid out in a row, or a pull-up sheet on a narrow screen,
- a help card with your lines and the keyboard shortcuts,
- the camera, sound, full screen and share buttons you list in `system`,
- choices kept between visits with `remember`, and read from the address with `readAddress`.

## Read values while you draw

`bar.on(id, fn)` is for things that happen once. In a drawing loop, read the current values instead:

```js
function frame() {
    const { wave, weather } = bar.state();
    drawPond(wave, weather);
    requestAnimationFrame(frame);
}
```

## Draw every frame from state

A picture runs the toy's drawing code again for each tile of a much larger canvas. Keep what the toy shows as data, and draw it all again every frame:

::: tip Good
Strokes, stones or particles kept in arrays, drawn from scratch each frame.
:::

::: warning Comes out at screen sharpness
Painting onto the canvas once and never clearing it, or feeding a canvas its own last frame.
:::

Every toy in the [examples](/examples) is written this way.

## Run the kit on your computer

You need [Node.js](https://nodejs.org).

```sh
npm start          # then open http://localhost:3000/examples/
npm test           # unit tests
npm run docs:dev   # this site
```

`/stress/` is a page that tries hard to break the bar and the pictures. Run it after any change to the kit.
