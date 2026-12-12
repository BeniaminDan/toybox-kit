/**
 * Writes rows straight into a PNG as they arrive, so a picture far bigger than
 * any canvas never has to fit in memory at once.
 *
 * @returns {import("../capture.js").Sink<{ blob: Blob }>}
 */
export function pngSink() {
    let width = 0;
    let previous;
    let writer;
    let collected;
    const parts = [];

    return {
        start(size) {
            width = size.width;
            previous = new Uint8Array(width * 4);
            const header = new Uint8Array(13);
            const view = new DataView(header.buffer);
            view.setUint32(0, size.width);
            view.setUint32(4, size.height);
            header[8] = 8; // bits per channel
            header[9] = 6; // RGBA
            parts.push(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header));

            const deflate = new CompressionStream("deflate");
            writer = deflate.writable.getWriter();
            collected = collect(deflate.readable, parts);
        },
        async write(rows, count) {
            const stride = width * 4;
            const filtered = new Uint8Array(count * (stride + 1));
            for (let row = 0; row < count; row++) {
                const pixels = rows.subarray(row * stride, (row + 1) * stride);
                const at = row * (stride + 1);
                filtered[at] = 2; // "Up" filter: cheap, and smooth pictures shrink well with it
                for (let i = 0; i < stride; i++) filtered[at + 1 + i] = pixels[i] - previous[i];
                previous.set(pixels);
            }
            await writer.ready;
            await writer.write(filtered);
        },
        async finish() {
            await writer.close();
            await collected;
            parts.push(chunk("IEND", new Uint8Array(0)));
            return { blob: new Blob(parts, { type: "image/png" }) };
        },
    };
}

// Gathers compressed output into IDAT chunks of about 1 MB.
async function collect(readable, parts) {
    let pending = [];
    let size = 0;
    const flush = () => {
        if (!size) return;
        const data = new Uint8Array(size);
        let at = 0;
        for (const piece of pending) {
            data.set(piece, at);
            at += piece.length;
        }
        parts.push(new Blob([chunk("IDAT", data)]));
        pending = [];
        size = 0;
    };
    const reader = readable.getReader();
    for (;;) {
        const { value: piece, done } = await reader.read();
        if (done) break;
        pending.push(piece);
        size += piece.length;
        if (size >= 1 << 20) flush();
    }
    flush();
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c;
});

function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
    const out = new Uint8Array(12 + data.length);
    const view = new DataView(out.buffer);
    view.setUint32(0, data.length);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8);
    view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
    return out;
}
