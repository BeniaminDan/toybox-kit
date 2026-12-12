/**
 * Layers are other 2D canvases the app draws into the captured one, like a
 * background painted once or a glow drawn on its own canvas. While capturing,
 * each is enlarged whole, so it stays as sharp as the rest of the picture.
 */

import { capturing, contexts } from "./canvas-size.js";

// About 256 MB per layer, and a side length every browser accepts.
const MAX_PIXELS = 64e6;
const MAX_SIDE = 16384;

export function createLayers({ size, context2d, scale, warnings }) {
    const layers = new Map();

    function adopt(canvas) {
        if (scale === 1 || layers.has(canvas) || capturing.has(canvas)) return;
        const found = contexts.get(canvas);
        if (found?.kind !== "2d") {
            warnings.add("Some layers come from other canvases and keep their own sharpness.");
            return;
        }

        const [width, height] = size.realSize(canvas);
        if (!width || !height) return;
        const fits = Math.floor(Math.min(Math.sqrt(MAX_PIXELS / (width * height)), MAX_SIDE / Math.max(width, height)));
        const layerScale = Math.min(scale, fits);
        if (layerScale <= 1) {
            warnings.add("Some layers come from other canvases and keep their own sharpness.");
            return;
        }
        if (layerScale < scale) warnings.add("Some layers were too big to enlarge fully, so they are a little softer.");

        // A copy keeps what the layer shows now: layers drawn once still appear, enlarged.
        const copy = new OffscreenCanvas(width, height);
        copy.getContext("2d").drawImage(canvas, 0, 0);
        const appState = context2d.saveState(found.context);

        const state = {
            layer: true,
            scale: layerScale,
            x: 0,
            y: 0,
            width,
            height,
            tileWidth: width * layerScale,
            tileHeight: height * layerScale,
            draws: 0,
            sources: new Set(),
            warnings,
        };
        capturing.set(canvas, state);
        size.setRealSize(canvas, state.tileWidth, state.tileHeight);
        context2d.restoreState(found.context, appState);
        context2d.paint(found.context, copy, state.tileWidth, state.tileHeight);
        layers.set(canvas, { state, copy, appState, context: found.context });
    }

    return {
        adopt,
        states: () => [...layers.values()].map((layer) => layer.state),
        restore() {
            for (const [canvas, { state, copy, appState, context }] of layers) {
                capturing.delete(canvas);
                size.setRealSize(canvas, state.width, state.height);
                context.drawImage(copy, 0, 0);
                context2d.restoreState(context, appState);
            }
            layers.clear();
        },
    };
}
