let added = false;

// Toys only load files from their own address, so the kit brings the site's font with it.
export function loadFont() {
    if (added || typeof FontFace === "undefined") return;
    added = true;
    const url = new URL("./fonts/Sora-Variable.woff2", import.meta.url);
    const face = new FontFace("Sora", `url(${url}) format("woff2")`, { weight: "100 900", display: "swap" });
    document.fonts.add(face);
    face.load().catch(() => {});
}
