import { defineConfig } from "vitepress";
import llms from "vitepress-plugin-llms";

export default defineConfig({
    title: "Toybox kit",
    description: "One toolbar for every toy: controls as data, a phone sheet, share links and 8K pictures.",
    base: "/toybox-kit/",
    cleanUrls: true,
    lastUpdated: true,
    appearance: false,
    head: [["link", { rel: "icon", href: "/toybox-kit/favicon.svg" }]],
    markdown: { theme: "github-light" },
    vite: { plugins: [llms()] },
    themeConfig: {
        logo: "/favicon.svg",
        nav: [
            { text: "Guide", link: "/guide/getting-started" },
            { text: "API", link: "/api" },
            { text: "Examples", link: "/examples" },
        ],
        sidebar: [
            {
                text: "Guide",
                items: [
                    { text: "Getting started", link: "/guide/getting-started" },
                    { text: "Controls", link: "/guide/controls" },
                    { text: "The bar's look", link: "/guide/look" },
                    { text: "Pictures", link: "/guide/pictures" },
                    { text: "Recipes", link: "/guide/recipes" },
                    { text: "Using it with AI tools", link: "/guide/ai" },
                ],
            },
            {
                text: "Reference",
                items: [
                    { text: "API", link: "/api" },
                    { text: "Examples", link: "/examples" },
                ],
            },
        ],
        socialLinks: [{ icon: "github", link: "https://github.com/BeniaminDan/toybox-kit" }],
        search: { provider: "local" },
        editLink: { pattern: "https://github.com/BeniaminDan/toybox-kit/edit/main/docs/:path" },
    },
});
