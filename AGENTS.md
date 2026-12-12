# Toybox kit

The shared toolbar for the toybox toys. Plain ES modules, no build step, no runtime dependencies. The README is the full reference; this file is the short version for coding agents.

## Building a toy with the kit

- Copy `src/` into the toy, for example as `public/vendor/toybar/`. Toys load files only from their own address, so never import from a CDN or a bare package name.
- Import the kit before the toy creates its canvas. canvas-hires installs when the kit loads and has to see the canvas being made, or pictures come out at screen size.
- Pass the scene's canvas as `backdrop`. The bar reads it to pick its light or dark look, to pick colours from the scene, and to save pictures.
- Describe controls as data in `items` and react with `bar.on(id, fn)`. Don't build toolbar buttons in the toy.
- Use `hold` for anything that can't be undone, `action` for one-off buttons and `choice` for modes.
- Draw straight into the backdrop canvas where you can. Helper canvases sized to the screen and effects that feed on their last frame come out at screen sharpness in pictures.
- Write help lines and hints in plain words, as a person would say them. `**bold**` in a hint marks the verb.

## Working on the kit

- `npm test` runs the unit tests with `node --test`. Pure logic lives outside `bar.js` so it can be tested without a DOM.
- `npm start` serves the demo at `/demo/` and the stress test at `/stress/`. Every case there should pass before a change lands; add a case for each bug fixed.
- Check the demo on a wide window and on a phone-sized one, where it becomes a sheet.
- `bar.js` wires things together. New behaviour goes in its own small module.
- The stylesheet is one file because the bar loads it into its shadow root. Restyle with `::part()` from the toy, not by editing the kit.
- After updating canvas-hires in `package.json`, run `npm run vendor` and commit `src/vendor/`.
- Comments say why, in a line or two. No banners, no history.
- The documentation lives in `docs/` (VitePress) and its toys in `examples/`. A change to the bar's options or methods updates `docs/api.md` and the guide page that covers it.
