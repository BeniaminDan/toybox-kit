export { install } from "./install.js";
export { pngSink } from "./sinks/png.js";
export { pixelsSink } from "./sinks/pixels.js";

/**
 * @typedef {import("./install.js").Hires} Hires
 * @typedef {import("./install.js").FramesOptions} FramesOptions
 * @typedef {import("./capture.js").CaptureOptions} CaptureOptions
 * @typedef {import("./capture.js").CaptureInfo} CaptureInfo
 * @typedef {import("./clock.js").Clock} Clock
 */
/**
 * @template T
 * @typedef {import("./capture.js").Sink<T>} Sink
 */
