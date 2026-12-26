import { defineConfig } from "vite";
import laravel from "laravel-vite-plugin";
import { bunny } from "laravel-vite-plugin/fonts";

export default defineConfig({
    plugins: [
        laravel({
            input: [
                "resources/css/app.css",
                "resources/js/app.js",
                "resources/js/explore.js",
            ],
            refresh: true,
            fonts: [bunny("Pixelify Sans", { weights: [400, 600] })],
        }),
    ],
});
