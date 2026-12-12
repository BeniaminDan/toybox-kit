# Examples

Five small toys, each one HTML file that imports the kit and draws on a canvas. Play with them here, then press **Take a picture and compare**: the toy's own bar saves a picture, and the same spot of an enlarged screenshot and of the picture sit side by side.

The source of every toy is in [`examples/`](https://github.com/BeniaminDan/toybox-kit/tree/main/examples).

## Line rose {#line-rose}

Dozens of hairline curves that spin into a rose. On screen they blur into ribbons; in a picture each line stands apart. A `knob` with detents for petals, a `slider`, a second `knob` and a `choice`, in the `pills` style.

<ToyViewer name="line-rose" />

## Harmonograph {#harmonograph}

A pen hung between two pendulums, drawing on paper. The whole drawing is worked out again every frame, so a picture can draw forty thousand points again at any size. A `choice` of ratios, a `squiggle` slider, a `colour`, a `toggle` chip and a solid `action`.

<ToyViewer name="harmonograph" />

## Zen garden {#zen-garden}

Drag to rake the sand, switch to Stone and tap to set one down. Strokes and stones are kept as data and the garden is raked again from them each frame. A `choice` of tools, a `stepper`, `swatches`, a `readout` tag and a `hold` to smooth it all away, in the `tuck` style.

<ToyViewer name="zen-garden" />

## Fireflies {#fireflies}

Tap the meadow and the fireflies nearby answer together, with a chime when sound is on. An `xy` pad for wind, a `slider` that shows its value, a `colour`, a `menu` with a toggle and a knob, and a live `readout`.

<ToyViewer name="fireflies" />

## Loom {#loom}

Cloth woven row by row. Checks swaps colours every four threads, which turns a twill into houndstooth. A `choice` of weaves, a `stepper`, two `swatches`, a `toggle`, a `readout` and a ghost `action`, in the `edge` style.

<ToyViewer name="loom" />
