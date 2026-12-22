import { rename } from "node:fs/promises";
import { createServer, defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/* The new site, apart from the live one: `npm run dev:next`, `npm run build:next` (into dist-next). */
const define = { __BUILT__: JSON.stringify(new Date().toISOString()) };
async function page() {
  const vite = await createServer({ configFile: false, cacheDir: "node_modules/.vite-prerender", define, plugins: [react()], appType: "custom", logLevel: "error", server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try { return await (await vite.ssrLoadModule("/src/one/render.jsx")).default(); } finally { await vite.close(); }
}
/* writes the page into the HTML, and the styles too, so that the first screen needs one file, one font and one picture */
const written = () => ({
  name: "written", enforce: "post",
  transformIndexHtml: { order: "pre", handler: async (html) => html.replace("<!--page-->", await page()) },
  generateBundle(_, bundle) {
    const html = bundle["next.html"], font = Object.keys(bundle).find((f) => f.endsWith(".woff2")), film = Object.keys(bundle).find((f) => /film-.*\.js$/.test(f)), sheet = Object.keys(bundle).find((f) => f.endsWith(".css"));
    if (!html || !font || !sheet || !film) this.error("The page, its font or its styles are missing.");
    html.source = String(html.source).replace(/\s*<link rel="stylesheet"[^>]*>/, () => `\n    <link rel="preload" as="font" type="font/woff2" href="/${font}" crossorigin />\n    <link rel="prefetch" as="script" href="/${film}" crossorigin />\n    <style>${bundle[sheet].source}</style>`); delete bundle[sheet];
  },
  async closeBundle() { await rename("dist-next/next.html", "dist-next/index.html").catch(() => {}); },
});
export default defineConfig({ define, plugins: [written()], optimizeDeps: { include: ["three"] }, build: { outDir: "dist-next", cssCodeSplit: false, assetsInlineLimit: 0, chunkSizeWarningLimit: 900, rollupOptions: { input: "next.html" } }, server: { open: false } });
