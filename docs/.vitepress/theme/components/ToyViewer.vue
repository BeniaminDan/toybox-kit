<script setup>
// One toy, live, with a button that saves a picture through its own bar and compares it.
import { ref } from "vue";
import { withBase } from "vitepress";
import Compare from "./Compare.vue";

const props = defineProps({
    name: { type: String, required: true },
    tall: { type: Boolean, default: false },
});

const frame = ref();
const scale = ref(4);
const progress = ref(0);
const busy = ref(false);
const result = ref(null);
const error = ref("");

async function shoot() {
    const app = frame.value.contentWindow;
    const { bar, canvas } = app.toy;
    busy.value = true;
    error.value = "";
    progress.value = 0;
    const started = performance.now();
    try {
        const screen = await app.createImageBitmap(canvas);
        const shot = await bar.capture({ save: false, scale: scale.value, onProgress: (share) => (progress.value = share) });
        if (result.value) URL.revokeObjectURL(result.value.url);
        result.value = {
            screen,
            full: await createImageBitmap(shot.blob),
            url: URL.createObjectURL(shot.blob),
            width: shot.width,
            height: shot.height,
            seconds: ((performance.now() - started) / 1000).toFixed(1),
            megabytes: (shot.blob.size / 1e6).toFixed(1),
            warnings: shot.warnings,
        };
    } catch (failure) {
        error.value = failure.message;
    } finally {
        busy.value = false;
    }
}
</script>

<template>
    <div class="viewer">
        <div class="frame" :class="{ tall }">
            <iframe ref="frame" :src="withBase(`/examples/${name}.html`)" :title="`${name} toy`" allow="fullscreen" />
        </div>
        <div class="controls">
            <div class="scales" role="radiogroup" aria-label="Scale">
                <button v-for="n in [2, 4, 8]" :key="n" type="button" role="radio" :aria-checked="scale === n" @click="scale = n">
                    {{ n }}×
                </button>
            </div>
            <button class="go" type="button" :disabled="busy" @click="shoot">
                <span class="fill" :style="{ width: `${progress * 100}%` }" />
                <span class="label">{{ busy ? `Drawing ${Math.round(progress * 100)}%` : "Take a picture and compare" }}</span>
            </button>
            <a :href="withBase(`/examples/${name}.html`)" target="_blank" class="open">Open on its own ↗</a>
        </div>
        <p v-if="error" class="error">{{ error }}</p>
        <template v-if="result">
            <dl class="stats">
                <div><dt>Screen</dt><dd>{{ result.screen.width }} × {{ result.screen.height }}</dd></div>
                <div><dt>Picture</dt><dd>{{ result.width }} × {{ result.height }}</dd></div>
                <div><dt>Took</dt><dd>{{ result.seconds }} s</dd></div>
                <div><dt>PNG</dt><dd><a :href="result.url" :download="`${name}-${result.width}x${result.height}.png`">{{ result.megabytes }} MB ↓</a></dd></div>
            </dl>
            <Compare :screen="result.screen" :full="result.full" />
            <p v-for="warning in result.warnings" :key="warning" class="warning">{{ warning }}</p>
        </template>
    </div>
</template>

<style scoped>
.viewer {
    margin: 22px 0 48px;
}

.frame {
    aspect-ratio: 16 / 10;
    border-radius: 18px;
    overflow: hidden;
    background: var(--night);
    box-shadow: 0 24px 50px -30px #3b2a1288;
}

.frame.tall {
    aspect-ratio: 4 / 3;
}

iframe {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
}

.controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin: 14px 0;
}

.scales {
    display: flex;
    padding: 3px;
    border-radius: 12px;
    background: var(--card);
    border: 1px solid var(--line);
}

.scales button {
    min-height: 36px;
    padding: 0 14px;
    border-radius: 9px;
    font: 500 14px var(--vp-font-family-mono);
    color: var(--soft);
}

.scales button[aria-checked="true"] {
    background: var(--ink);
    color: var(--paper);
}

.go {
    position: relative;
    overflow: hidden;
    min-height: 44px;
    padding: 0 20px;
    border-radius: 12px;
    background: var(--accent);
    color: #fff;
    font: 600 16px var(--serif);
    transition: filter 0.15s, transform 0.15s;
}

.go:hover {
    filter: brightness(1.08);
}

.go:active {
    transform: scale(0.98);
}

.go:disabled {
    cursor: progress;
    background: var(--ink);
}

.go .fill {
    position: absolute;
    inset: 0 auto 0 0;
    background: var(--accent);
    transition: width 0.15s;
}

.go .label {
    position: relative;
}

.open {
    margin-left: auto;
    font: 13px var(--vp-font-family-mono);
    color: var(--soft);
    text-decoration: none;
}

.stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
    margin: 0 0 16px;
}

.stats div {
    padding: 10px 14px;
    border-radius: 12px;
    background: var(--card);
    border: 1px solid var(--line);
}

.stats dt {
    font: 600 11px/1 var(--vp-font-family-mono);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--soft);
}

.stats dd {
    margin: 6px 0 0;
    font-size: 18px;
    font-variant-numeric: tabular-nums;
}

.stats a {
    color: var(--accent);
}

.error,
.warning {
    font: 14px var(--vp-font-family-mono);
    color: #b42318;
}

@media (max-width: 640px) {
    .stats {
        grid-template-columns: 1fr 1fr;
    }
}
</style>
