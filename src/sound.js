const MIN_GAP = 30; // ms, so fast drags don't buzz

// A soft click for knobs, steppers and the colour wheel, and a tiny buzz on phones.
export function createTicker() {
    let audio = null;
    let last = 0;

    return function tick(withSound) {
        const now = performance.now();
        if (now - last < MIN_GAP) return;
        last = now;

        if (matchMedia("(pointer: coarse)").matches) navigator.vibrate?.(4);
        if (!withSound) return;

        try {
            audio ??= new AudioContext();
            const t = audio.currentTime;
            const tone = audio.createOscillator();
            const volume = audio.createGain();
            tone.type = "triangle";
            tone.frequency.setValueAtTime(1900, t);
            tone.frequency.exponentialRampToValueAtTime(700, t + 0.03);
            volume.gain.setValueAtTime(0.045, t);
            volume.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
            tone.connect(volume).connect(audio.destination);
            tone.start(t);
            tone.stop(t + 0.06);
        } catch {
            // No audio on this device.
        }
    };
}
