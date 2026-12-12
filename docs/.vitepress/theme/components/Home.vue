<script setup>
import { withBase } from "vitepress";

const toys = [
    { name: "line-rose", title: "Line rose", text: "Knobs, a slider and a choice spin dozens of hairline curves." },
    { name: "harmonograph", title: "Harmonograph", text: "A pen on two pendulums. A colour, a toggle and an action." },
    { name: "zen-garden", title: "Zen garden", text: "Rake the sand, set stones. Swatches, a stepper and a hold." },
    { name: "fireflies", title: "Fireflies", text: "Tap to call them. An xy pad, a menu, sound and a live readout." },
    { name: "loom", title: "Loom", text: "Weave cloth row by row, with the bar in its edge style." },
];

const features = [
    { title: "Controls as data", text: "List knobs, sliders, choices and colours. Listen with bar.on(id). The kit lays them out." },
    { title: "A sheet on phones", text: "The bar becomes a pull-up sheet when it stops fitting, with no extra code." },
    { title: "Links and memory", text: "Choices are kept between visits, and a share link opens the toy as you left it." },
    { title: "Pictures at 8K", text: "The camera draws the scene again with canvas-hires, so lines stay thin." },
    { title: "Light or dark", text: "The bar reads what is behind each piece and picks dark or white bands." },
    { title: "No build step", text: "Plain ES modules. Copy src/ next to the toy and import it." },
];
</script>

<template>
    <div class="home">
        <section class="hero">
            <div class="words">
                <p class="kicker">toybox-kit <span>+</span> canvas-hires</p>
                <h1>One bar for every toy. A poster when you save it.</h1>
                <p class="lede">
                    A toy lists its controls and listens for changes. The kit draws the bar, turns it into a sheet on phones,
                    remembers choices, shares links, and saves the scene at about 8K, drawn again rather than enlarged.
                </p>
                <div class="actions">
                    <a class="primary" :href="withBase('/guide/getting-started')">Get started</a>
                    <a class="secondary" :href="withBase('/examples')">See the toys</a>
                </div>
                <pre class="install"><code>npm install github:BeniaminDan/toybox-kit</code></pre>
            </div>
            <div class="live">
                <iframe :src="withBase('/examples/line-rose.html')" title="Line rose toy" />
            </div>
        </section>

        <ol class="steps">
            <li>
                <b>Describe the controls</b>
                <p>Each control is a small object: a type, an id, a label and a value.</p>
                <code>{ type: "knob", id: "spin" }</code>
            </li>
            <li>
                <b>Listen to them</b>
                <p>The toy reacts to changes and reads values while it draws.</p>
                <code>bar.on("spin", setSpin)</code>
            </li>
            <li>
                <b>Press the camera</b>
                <p>Time stops and the toy's own drawing code runs again, tile by tile, into one big PNG.</p>
                <code>bar.capture()</code>
            </li>
        </ol>

        <section class="features">
            <div v-for="feature in features" :key="feature.title" class="feature">
                <b>{{ feature.title }}</b>
                <p>{{ feature.text }}</p>
            </div>
        </section>

        <section class="gallery">
            <h2>Five toys to play with</h2>
            <div class="cards">
                <a v-for="toy in toys" :key="toy.name" class="card" :href="withBase(`/examples#${toy.name}`)">
                    <img :src="withBase(`/toys/${toy.name}.webp`)" :alt="toy.title" loading="lazy" />
                    <b>{{ toy.title }}</b>
                    <span>{{ toy.text }}</span>
                </a>
            </div>
        </section>
    </div>
</template>

<style scoped>
.home {
    max-width: 1240px;
    margin: 0 auto;
    padding: 48px 24px 96px;
}

.hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
    gap: 40px;
    align-items: center;
}

.kicker {
    font: 600 13px/1 var(--vp-font-family-mono);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--soft);
}

.kicker span {
    color: var(--accent);
}

h1 {
    margin: 16px 0 18px;
    font-size: clamp(36px, 5vw, 60px);
    line-height: 1.02;
    letter-spacing: -0.02em;
    font-weight: 600;
}

.lede {
    font-size: 19px;
    line-height: 1.55;
    color: var(--soft);
}

.actions {
    display: flex;
    gap: 12px;
    margin: 26px 0 18px;
}

.actions a {
    padding: 12px 20px;
    border-radius: 12px;
    font-weight: 600;
    font-size: 16px;
    text-decoration: none;
}

.primary {
    background: var(--accent);
    color: #fff;
}

.secondary {
    border: 1px solid var(--ink);
    color: var(--ink);
}

.install {
    display: inline-block;
    margin: 0;
    padding: 10px 14px;
    border-radius: 10px;
    background: var(--ink);
    color: var(--paper);
    font: 13px var(--vp-font-family-mono);
}

.live {
    aspect-ratio: 4 / 3;
    border-radius: 22px;
    overflow: hidden;
    background: var(--night);
    box-shadow: 0 30px 60px -30px #3b2a1288;
}

.live iframe {
    width: 100%;
    height: 100%;
    border: 0;
    display: block;
}

.steps {
    list-style: none;
    counter-reset: step;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14px;
    margin: 56px 0 0;
    padding: 0;
}

.steps li {
    counter-increment: step;
    position: relative;
    padding: 18px 18px 18px 58px;
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: 16px;
}

.steps li::before {
    content: counter(step);
    position: absolute;
    left: 18px;
    top: 17px;
    width: 26px;
    height: 26px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--ink);
    color: var(--paper);
    font: 600 13px/1 var(--vp-font-family-mono);
}

.steps b,
.feature b {
    font-size: 18px;
}

.steps p,
.feature p {
    margin: 6px 0 0;
    color: var(--soft);
    line-height: 1.5;
}

.steps code {
    display: inline-block;
    margin-top: 10px;
    padding: 4px 8px;
    border-radius: 8px;
    background: #f1e7d5;
    font: 13px var(--vp-font-family-mono);
}

.features {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1px;
    margin-top: 56px;
    border: 1px solid var(--line);
    border-radius: 18px;
    overflow: hidden;
    background: var(--line);
}

.feature {
    padding: 22px;
    background: var(--paper);
}

.gallery h2 {
    margin: 64px 0 20px;
    font-size: 32px;
    letter-spacing: -0.01em;
}

.cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 16px;
}

.card {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px 10px 16px;
    border-radius: 18px;
    background: var(--card);
    border: 1px solid var(--line);
    color: var(--ink);
    text-decoration: none;
    transition: transform 0.2s, box-shadow 0.2s;
}

.card:hover {
    transform: translateY(-3px);
    box-shadow: 0 18px 30px -20px #3b2a1288;
}

.card img {
    width: 100%;
    aspect-ratio: 16 / 10;
    object-fit: cover;
    border-radius: 12px;
    margin-bottom: 6px;
}

.card b {
    font-size: 18px;
    padding: 0 6px;
}

.card span {
    font-size: 14px;
    line-height: 1.45;
    color: var(--soft);
    padding: 0 6px;
}

@media (max-width: 900px) {
    .hero,
    .steps,
    .features {
        grid-template-columns: 1fr;
    }
}
</style>
