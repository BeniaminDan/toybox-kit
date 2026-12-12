# The bar's look

Every toy gets the same bar in the same look: round pills, a striped shadow, Sora and little `//` labels. Options change how it sits on the toy.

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
| `theme` | `{ accent, accentInk }` to colour the small details |

The examples use different styles: Line rose `pills`, Zen garden `tuck`, Fireflies `frame`, Loom `edge`.

## Light or dark, on its own

With `tone: "auto"` and a `backdrop`, the bar samples what is behind each piece and picks dark bands on a light scene and white ones on a dark scene. Move the Harmonograph's ink or the Zen garden's sand and watch it keep up.

## Change it while the toy runs

`update` takes any option and redraws the bar:

```js
bar.on("layout", (style) => bar.update({ style }));
```

## Restyle a piece

Every piece of the bar is a CSS part, so the toy's own stylesheet can change it:

```css
.toybar::part(thumb) {
    background: #f78154;
}
```
