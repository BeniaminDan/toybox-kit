import DefaultTheme from "vitepress/theme";
import Compare from "./components/Compare.vue";
import Home from "./components/Home.vue";
import ToyViewer from "./components/ToyViewer.vue";
import "./style.css";

export default {
    extends: DefaultTheme,
    enhanceApp({ app }) {
        app.component("Home", Home);
        app.component("Compare", Compare);
        app.component("ToyViewer", ToyViewer);
    },
};
