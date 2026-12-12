/**
 * Shader rewrites, applied as the app compiles its shaders.
 *
 * Vertex shaders: whatever engine or camera made it, every vertex shader ends
 * by writing `gl_Position` in clip space. One extra step scales and moves
 * that position, so the GPU draws exactly one tile of a bigger picture.
 *
 * Fragment shaders: `gl_FragCoord` is mapped back to the app's own pixel
 * coordinates, now with sub-pixel steps, so shader art keeps its look.
 *
 * Both uniforms are zero by default, which leaves the shader unchanged.
 */

export const VERTEX_UNIFORM = "hires_clip";
export const FRAGMENT_UNIFORM = "hires_pixel";

// Directives that must stay above everything else.
function splitHeader(source) {
    const lines = source.split("\n");
    let end = 0;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (/^#\s*(version|extension)\b/.test(line)) end = i + 1;
        else if (line && !line.startsWith("//") && !line.startsWith("#")) break;
    }
    return [lines.slice(0, end), lines.slice(end).join("\n")];
}

/** @param {string} source */
export function rewriteVertexShader(source) {
    if (!/\bvoid\s+main\s*\(/.test(source)) return source;
    const [header, body] = splitHeader(source);
    const pointSize = /\bgl_PointSize\b/.test(body) ? ` gl_PointSize *= 1.0 + ${VERTEX_UNIFORM}_scale;` : "";
    return [
        ...header,
        `uniform highp vec4 ${VERTEX_UNIFORM};`,
        pointSize ? `uniform highp float ${VERTEX_UNIFORM}_scale;` : "",
        body.replace(/\bvoid\s+main\s*\(/, "void hires_main("),
        `void main() { hires_main(); gl_Position.xy = gl_Position.xy * (1.0 + ${VERTEX_UNIFORM}.xy) + ${VERTEX_UNIFORM}.zw * gl_Position.w;${pointSize} }`,
    ].join("\n");
}

/** @param {string} source */
export function rewriteFragmentShader(source) {
    if (!/\bgl_FragCoord\b/.test(source)) return source;
    const [header, body] = splitHeader(source);
    const u = FRAGMENT_UNIFORM;
    return [
        ...header,
        `uniform highp vec3 ${u};`,
        `#define hires_FragCoord vec4((gl_FragCoord.xy + ${u}.xy) * (1.0 + ${u}.z), gl_FragCoord.zw)`,
        body.replace(/\bgl_FragCoord\b/g, "hires_FragCoord"),
    ].join("\n");
}

/**
 * Where the app's viewport lands on the current tile.
 *
 * Returns the real viewport (the part of the app's viewport inside the tile)
 * and the clip-space step that maps the app's view onto it, as
 * `[scaleX - 1, scaleY - 1, moveX, moveY]`.
 *
 * @param {number[]} viewport The app's viewport, in its own pixels.
 * @param {{ scale: number, x: number, y: number, tileWidth: number, tileHeight: number }} tile
 *   Tile position in full-size pixels, with y counted from the bottom as WebGL does.
 */
export function tileViewport([vx, vy, vw, vh], { scale, x, y, tileWidth, tileHeight }) {
    const left = vx * scale - x;
    const bottom = vy * scale - y;
    const width = vw * scale;
    const height = vh * scale;
    const rx = Math.max(0, left);
    const ry = Math.max(0, bottom);
    const rw = Math.min(tileWidth, left + width) - rx;
    const rh = Math.min(tileHeight, bottom + height) - ry;
    if (rw <= 0 || rh <= 0) return { viewport: [0, 0, 0, 0], clip: [0, 0, 0, 0] };
    return {
        viewport: [rx, ry, rw, rh],
        clip: [
            width / rw - 1,
            height / rh - 1,
            (width + 2 * (left - rx)) / rw - 1,
            (height + 2 * (bottom - ry)) / rh - 1,
        ],
    };
}
