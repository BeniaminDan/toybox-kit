/**
 * Shows a still picture in place of the canvas while its buffer holds tiles,
 * so the page doesn't flicker during a capture. Returns a function that undoes it.
 *
 * @param {HTMLCanvasElement | OffscreenCanvas} canvas
 * @param {OffscreenCanvas} picture
 */
export async function cover(canvas, picture) {
    if (!canvas.style) return () => {};
    const { style } = canvas;
    const saved = [
        "width",
        "height",
        "backgroundImage",
        "backgroundSize",
        "backgroundRepeat",
        "objectFit",
        "objectPosition",
    ].map((name) => [name, style[name]]);
    const computed = getComputedStyle(canvas);
    const url = URL.createObjectURL(await picture.convertToBlob());

    // The size stays fixed, the picture sits behind, and the canvas's own pixels move out of view.
    Object.assign(style, {
        width: computed.width,
        height: computed.height,
        backgroundImage: `url("${url}")`,
        backgroundSize: "100% 100%",
        backgroundRepeat: "no-repeat",
        objectFit: "none",
        objectPosition: "-100000px 0",
    });

    return () => {
        for (const [name, value] of saved) style[name] = value;
        URL.revokeObjectURL(url);
    };
}
