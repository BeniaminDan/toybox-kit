# Controls

A control is a plain object in `items`. Every control can have:

| Field | What it does |
| --- | --- |
| `type` | Which control, from the list below. |
| `id` | The name you read and listen to, like `bar.get("wave")`. |
| `label` | The words on the control. |
| `value` | Where it starts. |
| `key` | A keyboard shortcut. |
| `remember: false` | Don't keep this one between visits. |

## The controls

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

## Which one to pick

- **Can it be undone?** If not, use `hold`, so it can't happen by accident. Zen garden's **Smooth** is a hold.
- **A mode?** Use `choice`. The Loom's **Weave** picks between four.
- **An amount?** `knob` when it turns something, like **Spin** in Line rose, `slider` when it fills something, like **Swarm** in Fireflies.
- **Two amounts that belong together?** Use `xy`, like the **Wind** pad in Fireflies.
- **Too many?** Put the rarely used ones in a `menu`, like the **Sky** menu in Fireflies.

## Values the toy sets

`readout` shows text the toy owns, like a score or a count. Set it from the toy:

```js
bar.set("lit", `${count} lit`);
```

`set` ignores values that don't fit the control, so a stray value can't break the bar.

## Icons

`action`, `choice` options and `menu` can show one of the kit's icons: `home`, `fullscreen`, `help`, `share`, `camera`, `more`, `close`, `sliders`, `picker`, `undo`.
