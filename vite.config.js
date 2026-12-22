import { createServer, defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const define = { __BUILT__: JSON.stringify(new Date().toISOString()) };

/* Writes the finished page into index.html, with its styles, so the first screen needs
   nothing but that file, one font and one picture. */
function prerender() {
  return {
    name: "prerender",
    apply: "build",
    enforce: "post",
    async generateBundle(_, bundle) {
      const vite = await createServer({ configFile: false, cacheDir: "node_modules/.vite-prerender", define, plugins: [react()], appType: "custom", logLevel: "error", server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
      let body;
      try {
        body = await (await vite.ssrLoadModule("/src/server.jsx")).default();
      } finally {
        await vite.close();
      }
      const page = bundle["index.html"];
      const font = Object.keys(bundle).find((f) => f.endsWith(".woff2"));
      let css = "";
      const entry = Object.values(bundle).find((f) => f.isEntry);
      page.source = String(page.source)
        .replace(/\s*<link rel="stylesheet"[^>]*href="[^"]*?(assets\/[^"]+\.css)"[^>]*>/g, (_all, file) => { css += bundle[file].source; delete bundle[file]; return ""; })
        .replace(/\s*<script type="module"[^>]*><\/script>/, "")
        .replace("</head>", () => `  <link rel="preload" as="font" type="font/woff2" href="/${font}" crossorigin />\n    <style>${css}</style>\n  </head>`)
        .replace('<div id="root"></div>', () => `<div id="root">${body}</div>\n    <script type="module" crossorigin fetchpriority="low" src="/${entry.fileName}"></script>`);
      if (!css || !font || !body.includes("<main>")) this.error("The page was not written out in full.");
    },
  };
}

export default defineConfig({
  define,
  plugins: [react(), prerender()],
  /* found up front, because the sections load them late */
  optimizeDeps: { include: ["motion/react", "motion/react-m", "react-icons/fi", "react-icons/fa6", "react-icons/ri", "react-icons/si"] },
  /* one stylesheet, because it goes into the page */
  build: { cssCodeSplit: false, assetsInlineLimit: 0 },
});
