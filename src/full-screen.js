const COVER = ";position:fixed;inset:0;z-index:2147483000;width:auto;height:auto;max-width:none;aspect-ratio:auto;border-radius:0";

// Full screen for the toy, or a page-covering stand-in on phones without the API.
export function createFullscreen(host) {
    let savedStyle = null;

    return {
        get faked() {
            return savedStyle !== null;
        },
        async toggle() {
            if (document.fullscreenElement === host) {
                document.exitFullscreen?.();
                return;
            }
            if (savedStyle !== null) {
                host.style.cssText = savedStyle;
                savedStyle = null;
                return;
            }
            try {
                await host.requestFullscreen();
            } catch {
                savedStyle = host.style.cssText;
                host.style.cssText += COVER;
            }
        },
        restore() {
            if (savedStyle !== null) host.style.cssText = savedStyle;
            savedStyle = null;
        },
    };
}
