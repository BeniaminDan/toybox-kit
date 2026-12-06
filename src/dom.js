const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(text) {
    return String(text ?? "").replace(/[&<>"']/g, (c) => ENTITIES[c]);
}

export function el(tag, className = "", attributes = {}) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    return node;
}

// Keeps a drag going when the pointer leaves the element.
export function capture(node, event) {
    try {
        node.setPointerCapture(event.pointerId);
    } catch {
        // The pointer is already gone.
    }
}

// Restarts a CSS animation that is already on the element.
export function replay(node, className) {
    node.classList.remove(className);
    void node.offsetWidth;
    node.classList.add(className);
}
