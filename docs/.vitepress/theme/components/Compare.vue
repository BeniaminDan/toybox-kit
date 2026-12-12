<script setup>
// The same spot of an enlarged screenshot and of the redrawn picture, side by side.
import { onMounted, ref, watch } from "vue";

const props = defineProps({
    screen: { type: Object, required: true },
    full: { type: Object, required: true },
});

const LOUPE = 480;
const map = ref();
const left = ref();
const right = ref();
const spot = ref({ x: 0.5, y: 0.5 });
const factor = () => props.full.width / props.screen.width;

// Starts where the picture is busiest, so the difference shows at once.
function busiest() {
    const { screen } = props;
    const probe = new OffscreenCanvas(screen.width, screen.height).getContext("2d", { willReadFrequently: true });
    probe.drawImage(screen, 0, 0);
    const { data, width, height } = probe.getImageData(0, 0, screen.width, screen.height);
    const half = LOUPE / factor() / 2;
    let best = { x: 0.5, y: 0.5, score: -1 };
    for (let cy = half; cy < height - half; cy += half) {
        for (let cx = half; cx < width - half; cx += half) {
            let score = 0;
            for (let y = cy - half; y < cy + half; y += 3) {
                for (let x = cx - half; x < cx + half; x += 3) {
                    const i = (Math.floor(y) * width + Math.floor(x)) * 4;
                    score += Math.abs(data[i] - data[i + 12]) + Math.abs(data[i + 1] - data[i + 13]);
                }
            }
            if (score > best.score) best = { x: cx / width, y: cy / height, score };
        }
    }
    return { x: best.x, y: best.y };
}

function paint() {
    const { screen, full } = props;
    const k = factor();
    const region = LOUPE / k;
    const sx = Math.max(0, Math.min(screen.width - region, spot.value.x * screen.width - region / 2));
    const sy = Math.max(0, Math.min(screen.height - region, spot.value.y * screen.height - region / 2));

    const m = map.value;
    m.width = 480;
    m.height = Math.round((480 * full.height) / full.width);
    const c = m.getContext("2d");
    c.drawImage(full, 0, 0, m.width, m.height);
    c.strokeStyle = "#d2502d";
    c.lineWidth = 3;
    c.strokeRect((sx / screen.width) * m.width, (sy / screen.height) * m.height, (region / screen.width) * m.width, (region / screen.height) * m.height);

    for (const [loupe, source, scale] of [
        [left.value, screen, 1],
        [right.value, full, k],
    ]) {
        loupe.width = loupe.height = LOUPE;
        const l = loupe.getContext("2d");
        l.imageSmoothingQuality = "high";
        l.drawImage(source, sx * scale, sy * scale, region * scale, region * scale, 0, 0, LOUPE, LOUPE);
    }
}

function pick(event) {
    const box = map.value.getBoundingClientRect();
    spot.value = {
        x: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)),
        y: Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)),
    };
}

function drag(event) {
    map.value.setPointerCapture(event.pointerId);
    pick(event);
}

onMounted(() => {
    spot.value = busiest();
    paint();
});
watch(spot, paint);
watch(() => props.full, () => {
    spot.value = busiest();
});
</script>

<template>
    <div class="compare">
        <canvas
            ref="map"
            class="map"
            aria-label="The whole picture. Drag to move the loupe."
            @pointerdown="drag"
            @pointermove="(e) => e.buttons && pick(e)"
        />
        <figure>
            <canvas ref="left" />
            <figcaption>Screenshot, enlarged</figcaption>
        </figure>
        <figure>
            <canvas ref="right" />
            <figcaption class="hires">Drawn again by canvas-hires</figcaption>
        </figure>
    </div>
</template>

<style scoped>
.compare {
    display: grid;
    grid-template-columns: minmax(140px, 0.7fr) 1fr 1fr;
    gap: 14px;
    align-items: start;
}

.map {
    width: 100%;
    border-radius: 10px;
    cursor: crosshair;
    touch-action: none;
    background: var(--night);
}

figure {
    margin: 0;
}

figure canvas {
    width: 100%;
    aspect-ratio: 1;
    border-radius: 12px;
    background: var(--night);
}

figcaption {
    margin-top: 8px;
    font: 600 11px/1.2 var(--vp-font-family-mono);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--soft);
}

figcaption.hires {
    color: var(--accent);
}

@media (max-width: 640px) {
    .compare {
        grid-template-columns: 1fr 1fr;
    }

    .map {
        grid-column: 1 / -1;
    }
}
</style>
