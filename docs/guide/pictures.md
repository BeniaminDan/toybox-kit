# Pictures

The camera button, and the <kbd>P</kbd> key, save a PNG of the scene at about 8K on its long side. It is not a screenshot made bigger: [canvas-hires](https://github.com/BeniaminDan/canvas-hires) runs the toy's own drawing code again on a much larger canvas.


## What happens when you press it

1. **The kit loads canvas-hires first.** It installs as soon as the kit is imported, so it sees the toy's canvas and every draw call.
2. **Time stops.** `requestAnimationFrame`, timers, `performance.now()` and `Date` all hold still, so every tile shows the same moment.
3. **The toy draws again, tile by tile.** Each tile is a piece of a canvas many times larger. Line widths, text and shapes are drawn at that size, so a hairline stays a hairline.
4. **The tiles are joined into one PNG** and downloaded as `toy-name-7680x4320.png`.

Try it on any toy in the [examples](/examples): each one has a button that puts the same spot of an enlarged screenshot and of the picture side by side.

## How big

The scale is picked so the long side lands near 7680 pixels, and never more than 16 times the canvas. A 1920 × 1080 canvas becomes 7680 × 4320.

Pass your own with `bar.capture({ scale: 4 })`.

## What comes out sharp

| Drawn how | In the picture |
| --- | --- |
| Straight into the backdrop canvas, every frame | Sharp |
| On a helper canvas, drawn into the backdrop every frame | Sharp, the helper is enlarged too |
| On a helper canvas painted once | The screen image, enlarged |
| Fed its own last frame (trails, feedback) | The screen image, enlarged |
| WebGL that works from `gl_FragCoord` or a resolution uniform | Sharp |

When part of the picture can only be enlarged, the toast says so and `warnings` lists why.

## Take a picture from code

```js
const { blob, width, height, warnings } = await bar.capture({ save: false });
```

`save: false` keeps the PNG instead of downloading it. `capture` takes any [canvas-hires option](https://beniamindan.github.io/canvas-hires/api) as well, plus `canvas` to pick a canvas other than `backdrop`. Listen for finished pictures with `bar.on("capture", (result) => …)`.
