import { action } from "./action.js";
import { choice } from "./choice.js";
import { colour } from "./colour.js";
import { hold } from "./hold.js";
import { knob } from "./knob.js";
import { readout } from "./readout.js";
import { slider } from "./slider.js";
import { stepper } from "./stepper.js";
import { swatches } from "./swatches.js";
import { toggle } from "./toggle.js";
import { xy } from "./xy.js";

const controls = new Map(Object.entries({ action, choice, colour, hold, knob, readout, slider, stepper, swatches, toggle, xy }));

// A control is a function (item, api) => ({ el, show(value) }). Registering a type again replaces it.
export function registerControl(type, make) {
    controls.set(type, make);
}

export function controlFor(type) {
    return controls.get(type);
}
