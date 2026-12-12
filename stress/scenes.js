// Small scenes with a known 1-pixel line, so a capture can be checked for sharpness.
export const LINE_X = 20;
export const LAYER_LINE_X = 40;

function sized(host, width, height, ratio = 1) {
    const canvas = document.createElement("canvas");
    canvas.style.cssText = `position:absolute;left:0;top:0;width:${width}px;height:${height}px`;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    host.append(canvas);
    return canvas;
}

function loop(draw) {
    let frame = 0;
    let running = true;
    const tick = (time) => {
        if (!running) return;
        draw(time);
        frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
        running = false;
        cancelAnimationFrame(frame);
    };
}

export function scene2d(host, { width = 320, height = 180, ratio = 1, layer = false, layerOnce = false } = {}) {
    const canvas = sized(host, width, height, ratio);
    const ctx = canvas.getContext("2d");
    let helper = null;
    if (layer || layerOnce) {
        helper = document.createElement("canvas");
        helper.width = width * ratio;
        helper.height = height * ratio;
        const h = helper.getContext("2d");
        const paint = () => {
            h.setTransform(ratio, 0, 0, ratio, 0, 0);
            h.clearRect(0, 0, width, height);
            h.fillStyle = "#fff";
            h.fillRect(LAYER_LINE_X, 0, 1, height);
        };
        paint();
        if (layer) helper.paint = paint;
    }
    let frames = 0;
    const stop = loop(() => {
        frames++;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = "#fff";
        ctx.fillRect(LINE_X, 0, 1, height);
        if (helper) {
            helper.paint?.();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.drawImage(helper, 0, 0);
        }
    });
    return { canvas, stop, frames: () => frames };
}

const VERTEX = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";
const FRAGMENT = `precision highp float;
uniform vec2 u_res;
void main(){
    float x = gl_FragCoord.x / u_res.x * ${"320.0"};
    float line = step(${LINE_X}.0, x) * step(x, ${LINE_X + 1}.0);
    gl_FragColor = vec4(vec3(line), 1.0);
}`;

export function sceneGl(host, { width = 320, height = 180, version = "webgl", preserve = false } = {}) {
    const canvas = sized(host, width, height);
    const gl = canvas.getContext(version, { preserveDrawingBuffer: preserve, antialias: false });
    const shader = (type, source) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, source);
        gl.compileShader(s);
        return s;
    };
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT.replace("320.0", `${width}.0`)));
    gl.linkProgram(program);
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const res = gl.getUniformLocation(program, "u_res");
    const stop = loop(() => {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(res, canvas.width, canvas.height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    return { canvas, stop };
}

export async function pixelsOf(blob) {
    const bitmap = await createImageBitmap(blob);
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(bitmap, 0, 0);
    const data = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
    return { width: bitmap.width, height: bitmap.height, at: (x, y) => data[(y * bitmap.width + x) * 4] };
}

// A 1-pixel line at `x` should come out `scale` pixels wide with hard edges.
export function lineIsSharp(image, x, scale) {
    const y = Math.floor(image.height / 2);
    const inside = image.at(Math.floor(x * scale + scale / 2), y);
    const before = image.at(Math.max(0, x * scale - 2), y);
    const after = image.at(Math.min(image.width - 1, (x + 1) * scale + 1), y);
    return { sharp: inside > 235 && before < 20 && after < 20, inside, before, after };
}
