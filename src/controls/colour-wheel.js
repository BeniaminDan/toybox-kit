import { el } from "../dom.js";
import { hslToHex } from "../colour.js";
import { clamp } from "../values.js";

const SIZE = 184;
const CENTRE = SIZE / 2;
const CANCEL = 34; // px from the middle that means "never mind"
const INNER = 40;
const OUTER = 90;

// The colour under a point on the wheel: angle picks the hue, distance the lightness.
export function wheelColour(dx, dy, saturation) {
    const distance = Math.hypot(dx, dy);
    if (distance < CANCEL) return null;
    const angle = Math.atan2(dx, -dy);
    const hue = ((angle * 180) / Math.PI + 360) % 360;
    const radius = clamp(distance, INNER, OUTER);
    const lightness = 26 + ((radius - INNER) / (OUTER - INNER)) * 54;
    return { hex: hslToHex(hue, saturation, lightness), hue, lightness, angle, radius };
}

// Press, hold and drag outward from the orb. Returns a handle for the drag.
export function openWheel(api, orb, saturation, onPick) {
    const host = api.host.getBoundingClientRect();
    const anchor = orb.getBoundingClientRect();
    const x = clamp(anchor.left + anchor.width / 2 - host.left, CENTRE + 4, host.width - CENTRE - 4);
    const y = clamp(anchor.top + anchor.height / 2 - host.top, CENTRE + 4, host.height - CENTRE - 4);

    const wheel = el("div", "wheel");
    wheel.classList.toggle("on-light", api.isLight());
    wheel.style.left = `${x}px`;
    wheel.style.top = `${y}px`;
    wheel.innerHTML = '<i class="wheel-shadow"></i><i class="wheel-colours"></i><i class="wheel-lines"></i><i class="wheel-centre"></i><i class="wheel-marker"></i>';
    const marker = wheel.querySelector(".wheel-marker");
    api.overlay(wheel);

    const original = api.get();
    let picked = null;
    let sector = -1;

    return {
        move(clientX, clientY) {
            picked = wheelColour(clientX - host.left - x, clientY - host.top - y, saturation);
            wheel.classList.toggle("cancel", !picked);
            const colour = picked ? picked.hex : original;
            wheel.style.setProperty("--c", colour);
            onPick(colour);
            if (!picked) return;

            marker.style.left = `${CENTRE + Math.sin(picked.angle) * picked.radius}px`;
            marker.style.top = `${CENTRE - Math.cos(picked.angle) * picked.radius}px`;
            const next = Math.floor(picked.hue / 30);
            if (sector >= 0 && next !== sector) api.tick();
            sector = next;
        },
        close(keep) {
            const colour = keep && picked ? picked.hex : original;
            wheel.classList.add("out");
            setTimeout(() => wheel.remove(), 200);
            return { colour, changed: colour !== original };
        },
    };
}
