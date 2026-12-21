import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync("./package.json", "utf8"));

// base "./" keeps the build working on GitHub Pages, in the Android app, and on any sub-path.
// APP_BUILD is set by the Android workflow (the GitHub run number). It is 0 on the web.
export default defineConfig({
  plugins: [react()],
  base: "./",
  define: {
    __APP_BUILD__: JSON.stringify(Number(process.env.APP_BUILD ?? 0)),
    __APP_RELEASE__: JSON.stringify(pkg.version),
  },
});
