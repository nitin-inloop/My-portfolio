/* node shoot.mjs --look day --out DIR --bpm 130 [--fps 60 --samples 12 --scale 1 --from 0 --to 76 --at 1,2,3 --pages 3 --shutter .5 --part 0/4]
   draws every frame that is not there yet; --at takes single beats instead;
   a browser draws on one processor only, so start one with --part 0/4, one with --part 1/4 and so on */
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const require = createRequire(import.meta.url); const { chromium } = require(process.env.PLAYWRIGHT ?? "playwright");
const a = Object.fromEntries(process.argv.slice(2).join(" ").split("--").filter(Boolean).map((s) => s.trim().split(" "))); const root = path.resolve(import.meta.dirname, "../.."), out = path.resolve(a.out); fs.mkdirSync(out, { recursive: true });
const kinds = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".webp": "image/webp", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname);
  if (u.startsWith("/save/")) { const parts = []; q.on("data", (d) => parts.push(d)).on("end", () => { fs.writeFileSync(path.join(out, path.basename(u)), Buffer.concat(parts)); r.end("ok"); }); return; }
  const f = path.join(root, u); if (!f.startsWith(root) || !fs.existsSync(f)) { r.statusCode = 404; r.end(); return; } r.setHeader("content-type", kinds[path.extname(f)] ?? "application/octet-stream"); fs.createReadStream(f).pipe(r); }).listen(0);
await new Promise((r) => server.once("listening", r)); const url = `http://127.0.0.1:${server.address().port}/video/wall/index.html?look=${a.look ?? "day"}&samples=${a.samples ?? 12}&scale=${a.scale ?? 1}`;
const [part, of] = (a.part ?? "0/1").split("/").map(Number), fps = +(a.fps ?? 60), bpm = +(a.bpm ?? 120), per = bpm / 60 / fps, shutter = per * +(a.shutter ?? 0.5); const todo = a.at ? a.at.split(",").map((b) => [+b, `b${(+b).toFixed(2).padStart(5, "0")}.jpg`]) : [];
if (!a.at) for (let n = Math.ceil(+(a.from ?? 0) / per); n * per < +(a.to ?? 76); n++) { const f = String(n).padStart(5, "0") + ".jpg"; if (n % of === part && !fs.existsSync(path.join(out, f))) todo.push([n * per, f]); }
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }); let i = 0, ms = 0, looks = 0; const t0 = Date.now();
await Promise.all(Array.from({ length: Math.min(+(a.pages ?? 3), todo.length) }, async () => { const p = await browser.newPage(); p.on("pageerror", (e) => { console.log("page:", e.message); process.exitCode = 1; }); p.on("console", (m) => m.type() !== "log" && !m.text().includes("ReadPixels") && console.log("page:", m.text().slice(0, 600)));
  await p.goto(url); await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
  while (i < todo.length) { const k = i++; const [b, f] = todo[k]; const [t, n] = await p.evaluate(async ([b, s, k, f]) => { const t = window.shoot(b, s, k); await window.save(f); return t; }, [b, shutter, k, f]); ms += t; looks += n; if (a.tell) console.log(f, n, "looks"); if (k % 100 === 99) console.log(k + 1, "of", todo.length, Math.round((Date.now() - t0) / 1000) + " s"); } }));
console.log("done", todo.length, "frames,", ((Date.now() - t0) / 1000).toFixed(1), "s, each", Math.round(ms / Math.max(1, todo.length)), "ms,", (looks / Math.max(1, todo.length)).toFixed(1), "looks"); await browser.close(); server.close();
