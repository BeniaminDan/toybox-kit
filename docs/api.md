# API

```js
import { createToybar, registerControl } from "./vendor/toybar/index.js";
```

## createToybar(host, options)

Makes a bar inside `host` and returns it. Import the kit before the toy makes its canvas, so pictures come out at full size.

| Option | Type | What it does |
| --- | --- | --- |
| `name` | `string` | The toy's name, shown as a `//` label and used for picture file names. |
| `hint` | `string` | A first-time instruction. `**bold**` marks the verb. |
| `help` | `string[]` | Lines for the "How to play" card. |
| `backdrop` | `HTMLCanvasElement` | The scene's canvas. Used for the tone and for pictures. |
| `items` | `Item[]` | The controls. See [Controls](/guide/controls). |
| `system` | `string[]` | Any of `"home"`, `"capture"`, `"sound"`, `"help"`, `"fullscreen"`, `"share"`. Default all but share. |
| `remember` | `boolean` | Keep choices between visits. |
| `readAddress` | `boolean` | Let a link set controls, like `?weather=storm`. |
| `home` | `{ href, label, hideWhenFramed }` | Where the home pill goes. |
| `soundOn` | `boolean` | Whether sound starts on. Default `false`. |
| `style`, `tone`, `stripes`, `position`, `size`, `roundness`, `layout`, `autoHide`, `theme` | | See [The bar's look](/guide/look). |

## Item

| Field | Type | What it does |
| --- | --- | --- |
| `type` | `string` | A built-in control or one added with `registerControl`. |
| `id` | `string` | The name for `on`, `get`, `set`, saved values and links. |
| `label` | `string` | The words on the control. |
| `value` | `any` | Where it starts. |
| `key` | `string \| string[]` | Keyboard shortcut. |
| `remember` | `boolean` | `false` keeps it out of saved values and share links. |
| `items` | `Item[]` | A menu's controls. |

Each type adds its own fields, listed in [Controls](/guide/controls).

## The bar

| Method | What it does |
| --- | --- |
| `on(id, fn)`, `off(id, fn)` | Listen to one control, or to `"change"`, `"action"`, `"sound"` and `"capture"`. |
| `get(id)`, `state()` | Read one value, or a copy of all of them. |
| `set(id, value)` | Set a value from the toy. Ignored if it doesn't fit the control. |
| `hint(text)`, `toast(text)` | Change the hint, or show a short message. |
| `capture(options)` | Save a picture, as the camera does. Resolves to `{ blob, width, height, warnings }`. |
| `update(options)` | Change any option and redraw the bar. |
| `destroy()` | Remove the bar and everything it listens to. |
| `element` | The bar's host element, with the shadow root inside. |

### Events

| Name | Called with |
| --- | --- |
| a control's `id` | its new value, or nothing for `action` and `hold` |
| `"change"` | `(id, value, state)` for any control and for sound |
| `"action"` | `(id)` for any `action` or `hold` |
| `"sound"` | `(on)` |
| `"capture"` | `({ blob, width, height, warnings })` after a picture |

### capture(options)

| Option | Default | What it does |
| --- | --- | --- |
| `save` | `true` | `false` keeps the PNG instead of downloading it. |
| `canvas` | `backdrop` | Another canvas to take a picture of. |
| `scale` | about 8K, at most 16 | How many times bigger than the canvas. |
| `onProgress` | | Called with a share from 0 to 1. |
| any [canvas-hires option](https://beniamindan.github.io/canvas-hires/api) | | Passed through. |

Only one picture is taken at a time. Calling `capture` again while one is saving returns the same promise.

## registerControl(type, make)

Adds a control type. `make(item, api)` returns `{ el, show(value) }`. `api.set(value)` changes the value as if the person did. See [Recipes](/guide/recipes#a-control-of-your-own).
