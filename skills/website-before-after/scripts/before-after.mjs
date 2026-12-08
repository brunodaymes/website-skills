#!/usr/bin/env node
// Build a before/after page to show a client: the old site and the new one at the same size, with a slider,
// on desktop and on phone, plus both full pages side by side. One self-contained folder you can host anywhere.
//
// Usage: node before-after.mjs <before: url> <after: url | index.html | folder> [--out before-after] [--title "Name"]
import { copyFileSync, existsSync, mkdirSync, statSync, writeFileSync, createReadStream } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, resolve } from "node:path";

let chromium;
try { ({ chromium } = await import("playwright")); } catch {
  console.error("Playwright is missing. Run: npm i -D playwright && npx playwright install chromium");
  process.exit(2);
}
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const pos = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && ["--out", "--title"].includes(argv[i - 1])));
if (pos.length < 2) { console.error('usage: node before-after.mjs <before-url> <after: url | index.html | folder> [--out before-after] [--title "Name"]'); process.exit(2); }
const before = /^https?:\/\//.test(pos[0]) ? pos[0] : `https://${pos[0]}`, out = opt("out", "before-after");
const title = opt("title", new URL(before).hostname.replace(/^www\./, ""));
mkdirSync(out, { recursive: true });

const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".woff": "font/woff", ".mp4": "video/mp4" };
let after = pos[1], server;
if (!/^https?:\/\//.test(after)) {
  const abs = resolve(after), root = existsSync(abs) && statSync(abs).isDirectory() ? abs : dirname(abs), file = root === abs ? "index.html" : abs.slice(root.length + 1);
  server = createServer((req, res) => {
    let p = join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!p.startsWith(root)) { res.writeHead(403).end(); return; }
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
    if (!existsSync(p)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "content-type": TYPES[extname(p).toLowerCase()] ?? "application/octet-stream" });
    createReadStream(p).pipe(res);
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  after = `http://127.0.0.1:${server.address().port}/${file}`;
}

const browser = await chromium.launch();
async function shoot(url, w, h, prefix) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "load", timeout: 45000 });
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += Math.round(innerHeight * 0.8)) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); });
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(out, `${prefix}-top.png`) });
  await page.screenshot({ path: join(out, `${prefix}-full.png`), fullPage: true });
  await ctx.close();
}
await shoot(before, 1440, 900, "before-1440");
await shoot(after, 1440, 900, "after-1440");
await shoot(before, 390, 844, "before-390");
await shoot(after, 390, 844, "after-390");
await browser.close();
server?.close();
if (!/^https?:\/\//.test(pos[1])) {
  // a local "after" is copied next to the page, so the live version opens from the same folder
  const abs = resolve(pos[1]), root = statSync(abs).isDirectory() ? abs : dirname(abs);
  if (existsSync(join(root, "index.html"))) copyFileSync(join(root, "index.html"), join(out, "new-site-snapshot.html"));
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const slider = (w, h, label) => `
<figure class="cmp" style="--ratio:${w}/${h}">
  <img src="after-${w}-top.png" alt="New ${label} version" width="${w}" height="${h}">
  <div class="before" aria-hidden="true"><img src="before-${w}-top.png" alt="" width="${w}" height="${h}"></div>
  <input type="range" min="0" max="100" value="50" aria-label="Move to compare the ${label} versions">
  <figcaption><span>Before</span><span>After</span></figcaption>
</figure>`;
writeFileSync(join(out, "index.html"), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${esc(title)}: before and after</title>
<style>
:root{--ink:#0b0d12;--paper:#f2efe9;--line:#d9d4ca;--accent:#3d5afe}
*{box-sizing:border-box}html,body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1200px;margin:0 auto;padding:48px 20px 96px}
h1{font-size:clamp(28px,4vw,44px);line-height:1.1;margin:0 0 8px;letter-spacing:-.02em}
p.sub{margin:0 0 40px;color:#555}
h2{font-size:18px;margin:48px 0 12px}
.cmp{position:relative;margin:0;aspect-ratio:var(--ratio);border-radius:12px;overflow:hidden;box-shadow:0 1px 0 var(--line),0 20px 40px -24px rgba(0,0,0,.35)}
.cmp img{display:block;width:100%;height:100%;object-fit:cover}
.cmp .before{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--pos,50%)) 0 0)}
.cmp::after{content:"";position:absolute;top:0;bottom:0;left:var(--pos,50%);width:2px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.2);pointer-events:none}
.cmp input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}
.cmp figcaption{position:absolute;inset:auto 12px 12px;display:flex;justify-content:space-between;pointer-events:none}
.cmp figcaption span{background:rgba(11,13,18,.78);color:#fff;font-size:13px;padding:4px 10px;border-radius:99px}
.phone{max-width:390px}
.full{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}
.full figure{margin:0}.full img{width:100%;height:auto;display:block;border-radius:8px;border:1px solid var(--line)}
.full figcaption{font-size:13px;color:#555;margin:0 0 6px}
@media (max-width:700px){.full{grid-template-columns:1fr}}
</style></head><body><main>
<h1>${esc(title)}</h1>
<p class="sub">The current site and the new version, at the same size. Drag across each picture to compare.</p>
<h2>Desktop</h2>${slider(1440, 900, "desktop")}
<h2>Phone</h2><div class="phone">${slider(390, 844, "phone")}</div>
<h2>The whole page</h2>
<div class="full"><figure><figcaption>Before</figcaption><img src="before-1440-full.png" alt="The current site, whole page" loading="lazy"></figure>
<figure><figcaption>After</figcaption><img src="after-1440-full.png" alt="The new version, whole page" loading="lazy"></figure></div>
</main>
<script>for(const f of document.querySelectorAll(".cmp")){const r=f.querySelector("input");const s=()=>f.style.setProperty("--pos",r.value+"%");r.addEventListener("input",s);s()}</script>
</body></html>
`);
console.log(`Before/after page: ${out}/index.html (self-contained; host the folder anywhere, it is marked noindex).`);
