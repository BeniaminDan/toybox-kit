import { createToybar, registerControl } from "../src/index.js";
import { install } from "../src/vendor/canvas-hires/index.js";
import { kitCases } from "./kit-cases.js";
import { captureCases } from "./capture-cases.js";

const hires = install();
const stage = document.getElementById("stage");
const table = document.getElementById("results");
const summary = document.getElementById("summary");

const errors = [];
addEventListener("error", (event) => errors.push(event.error?.stack ?? event.message));
addEventListener("unhandledrejection", (event) => errors.push(String(event.reason?.stack ?? event.reason)));
const consoleError = console.error;
console.error = (...args) => {
    errors.push(args.map((a) => a?.stack ?? String(a)).join(" "));
    consoleError(...args);
};

const realWait = (ms) => hires.clock.sleep(ms);
// canvas-hires stops performance.now() and Date.now() during captures; the real Date sits behind its stand-in.
const realNow = () => Object.getPrototypeOf(Date).now();

function host() {
    const node = document.createElement("div");
    node.style.cssText = "position:absolute;inset:0";
    stage.append(node);
    return node;
}

function timeout(promise, ms, what) {
    return Promise.race([promise, realWait(ms).then(() => Promise.reject(new Error(`${what} took over ${ms} ms`)))]);
}

const tools = { createToybar, registerControl, hires, host, stage, realWait, timeout, errors };

function row(name) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td class="run">…</td><td></td><td><code></code></td>`;
    tr.children[1].textContent = name;
    table.append(tr);
    return tr;
}

async function runCase({ name, run, known }) {
    const tr = row(name);
    const failures = [];
    const notes = [];
    const check = (ok, message) => {
        if (!ok) failures.push(message);
        return ok;
    };
    const note = (text) => notes.push(text);
    errors.length = 0;
    const started = realNow();
    try {
        await timeout(run({ ...tools, check, note }), 60_000, "The case");
    } catch (error) {
        failures.push(`Threw: ${error?.stack ?? error}`);
    }
    for (let i = 0; i < 300 && hires.clock.paused; i++) await realWait(100);
    if (hires.clock.paused) {
        failures.push("The page clock is still paused after the case.");
        hires.clock.resume();
    }
    for (const error of errors) failures.push(`Page error: ${error}`);
    for (const leftover of stage.querySelectorAll(".toybar")) leftover.remove();
    stage.replaceChildren();

    const status = failures.length ? (known ? "known" : "fail") : "pass";
    const ms = Math.round(realNow() - started);
    tr.children[0].className = status;
    tr.children[0].textContent = status;
    tr.children[2].firstChild.textContent = [...failures, ...notes, `${ms} ms`].join("\n");
    return { name, status, failures, notes, ms };
}

async function runAll() {
    table.replaceChildren();
    summary.textContent = "Running…";
    const results = [];
    for (const test of [...kitCases, ...captureCases]) results.push(await runCase(test));
    const count = (s) => results.filter((r) => r.status === s).length;
    summary.textContent = `${count("pass")} passed, ${count("fail")} failed, ${count("known")} known`;
    window.stressResults = results;
    return results;
}

document.getElementById("again").addEventListener("click", runAll);
window.stressRun = runAll;
window.stressDone = runAll();
