import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" keeps the build working on GitHub Pages, in the Android app, and on any sub-path.
// APP_BUILD is set by the Android workflow (the GitHub run number). It is 0 on the web.
export default defineConfig({
  plugins: [react()],
  base: "./",
  define: {
    __APP_BUILD__: JSON.stringify(Number(process.env.APP_BUILD ?? 0)),
  },
});
