#!/usr/bin/env node
// Check a redesigned page the way a client will see it, not just the top of it:
//  - screenshots at scroll checkpoints (0, 25, 50, 75, 100%) on desktop (1440) and phone (390), flagging stuck scroll stages
//  - sideways scroll, broken images, console errors, failed requests, missing or duplicate <h1>
//  - with --capture: text fidelity (any visible text that is not on the original site) and links that the original site does not have
//  - accessibility (WCAG 2.1 AA, serious and critical) when axe-core is installed
//
// Usage: node check.mjs <url | index.html | folder> [--capture site-capture] [--out check] [--stops 0,25,50,75,100] [--reduced]
// Exit code 1 when something blocking is found; report.json has everything.
import { createHash } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, extname, join, resolve } from "node:path";

let chromium;
try { ({ chromium } = await import("playwright")); } catch {
  console.error("Playwright is missing. Run: npm i -D playwright && npx playwright install chromium");
  process.exit(2);
}

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
const target = argv.find((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1].startsWith("--") && ["--capture", "--out", "--stops"].includes(argv[i - 1])));
if (!target) { console.error("usage: node check.mjs <url | index.html | folder> [--capture site-capture] [--out check] [--stops 0,25,50,75,100] [--reduced]"); process.exit(2); }
const out = opt("out", "check"), stops = opt("stops", "0,25,50,75,100").split(",").map(Number), captureDir = opt("capture", null);
mkdirSync(out, { recursive: true });

// A local file or folder is served over http, so relative assets and fonts load as they will in production.
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".gif": "image/gif", ".woff2": "font/woff2", ".woff": "font/woff", ".mp4": "video/mp4", ".webm": "video/webm", ".ico": "image/x-icon" };
let url = target, server;
if (!/^https?:\/\//.test(target)) {
  const abs = resolve(target), root = existsSync(abs) && statSync(abs).isDirectory() ? abs : dirname(abs), file = root === abs ? "index.html" : abs.slice(root.length + 1);
  server = createServer((req, res) => {
    let p = join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!p.startsWith(root)) { res.writeHead(403).end(); return; }
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
    if (!existsSync(p)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "content-type": TYPES[extname(p).toLowerCase()] ?? "application/octet-stream" });
    createReadStream(p).pipe(res);
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  url = `http://127.0.0.1:${server.address().port}/${file}`;
}

const norm = (t) => (t || "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/\s+/g, " ").trim().toLowerCase();
let original = null;
if (captureDir) {
  const site = JSON.parse(readFileSync(join(captureDir, "site.json"), "utf8"));
  original = {
    corpus: site.pages.flatMap((p) => [p.title, p.description, ...p.blocks.map((b) => b.text), ...p.images.map((i) => i.alt), ...p.links.map((l) => l.text)]).map(norm).join("\n"),
    hrefs: new Set(site.pages.flatMap((p) => [p.url, ...p.links.map((l) => l.href)]).map((h) => h.replace(/\/+$/, "").replace(/#.*$/, ""))),
    blocks: site.pages[0]?.blocks.map((b) => b.text) ?? [],
  };
}
let axePath = null;
try { axePath = createRequire(join(process.cwd(), "x.js")).resolve("axe-core/axe.min.js"); } catch { /* optional */ }

const blocking = [], notes = [], report = { url: target, checkedAt: new Date().toISOString(), viewports: {} };
const browser = await chromium.launch();
const passes = [["desktop", { width: 1440, height: 900 }, "no-preference"], ["mobile", { width: 390, height: 844 }, "no-preference"]];
if (argv.includes("--reduced")) passes.push(["reduced-mobile", { width: 390, height: 844 }, "reduce"]);

for (const [name, viewport, reducedMotion] of passes) {
  const ctx = await browser.newContext({ viewport, reducedMotion, deviceScaleFactor: 1 });
  const page = await ctx.newPage(), errors = [], failed = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
  page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 200)));
  page.on("requestfailed", (r) => failed.push(`${r.url().slice(0, 120)} (${r.failure()?.errorText ?? "failed"})`));
  page.on("response", (r) => { if (r.status() >= 400) failed.push(`${r.url().slice(0, 120)} (HTTP ${r.status()})`); });
  await page.goto(url, { waitUntil: "load", timeout: 45000 });
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  await page.screenshot({ path: join(out, `${name}-first-paint.png`) });
  const shots = [];
  let last = null;
  for (const s of stops) {
    await page.evaluate((f) => scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * f)), s / 100);
    await page.waitForTimeout(700);
    const buf = await page.screenshot({ path: join(out, `${name}-${String(s).padStart(3, "0")}.png`) });
    const hash = createHash("sha1").update(buf).digest("hex");
    shots.push({ stop: s, file: `${name}-${String(s).padStart(3, "0")}.png`, sameAsPrevious: hash === last });
    last = hash;
  }
  await page.evaluate(() => scrollTo(0, 0));
  const facts = await page.evaluate(() => {
    const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
    const BLOCK = "h1,h2,h3,h4,h5,h6,p,li,blockquote,figcaption,td,th,dt,dd,label,button,a,summary,address,small";
    const blocks = [...document.querySelectorAll(BLOCK)].filter((el) => vis(el) && !el.querySelector(BLOCK)).map((el) => el.innerText.replace(/\s+/g, " ").trim()).filter((t) => t.length > 1);
    const h1 = document.querySelector("h1");
    const h1Font = h1 ? getComputedStyle(h1).fontFamily.split(",")[0].replace(/["']/g, "").trim() : null;
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      height: document.documentElement.scrollHeight,
      h1Count: document.querySelectorAll("h1").length,
      h1FontLoaded: h1Font ? document.fonts.check(`16px "${h1Font}"`) : null, h1Font,
      brokenImages: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && !i.loading?.includes("lazy")).map((i) => i.currentSrc || i.src),
      upscaled: [...document.images].filter((i) => i.naturalWidth > 0 && i.getBoundingClientRect().width > i.naturalWidth * 1.15).map((i) => `${(i.currentSrc || i.src).split("/").pop()} shown at ${Math.round(i.getBoundingClientRect().width)}px, natural ${i.naturalWidth}px`),
      blocks,
      // every visible text node on its own: a line built from two pieces of the original is checked piece by piece
      pieces: (() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), r = []; let n; while ((n = w.nextNode())) { const el = n.parentElement, t = n.textContent.replace(/\s+/g, " ").trim(); if (el && t.length > 2 && !["SCRIPT", "STYLE", "NOSCRIPT"].includes(el.tagName) && vis(el)) r.push(t); } return r; })(),
      hrefs: [...document.querySelectorAll("a[href]")].map((a) => a.href),
      groundIsPure: ["rgb(0, 0, 0)", "rgb(255, 255, 255)"].includes(getComputedStyle(document.body).backgroundColor),
    };
  });
  let a11y = null;
  if (axePath && name !== "reduced-mobile") {
    await page.addScriptTag({ path: axePath });
    a11y = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] })).violations
      .filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length })));
  }
  await ctx.close();
  report.viewports[name] = { shots, errors, failed, ...facts, blocks: undefined, pieces: undefined, accessibility: a11y };
  const tag = `[${name}]`;
  if (facts.overflow > 1) blocking.push(`${tag} the page scrolls sideways by ${facts.overflow}px`);
  if (facts.brokenImages.length) blocking.push(`${tag} broken images: ${facts.brokenImages.slice(0, 5).join(", ")}`);
  if (errors.length) blocking.push(`${tag} console errors: ${errors.slice(0, 3).join(" | ")}`);
  if (failed.length) blocking.push(`${tag} failed requests: ${failed.slice(0, 3).join(" | ")}`);
  if (facts.h1Count !== 1) blocking.push(`${tag} the page has ${facts.h1Count} <h1> (it needs exactly one)`);
  if (facts.h1FontLoaded === false) blocking.push(`${tag} the <h1> font "${facts.h1Font}" did not load (it falls back to a system font)`);
  if (facts.upscaled.length) blocking.push(`${tag} images shown larger than their natural size (they look blurry): ${facts.upscaled.slice(0, 3).join("; ")}`);
  if (a11y?.length) blocking.push(`${tag} accessibility: ${a11y.map((v) => `${v.id} (${v.impact}, ${v.nodes}x)`).join(", ")}`);
  const stuck = shots.filter((s) => s.sameAsPrevious).map((s) => `${s.stop}%`);
  if (stuck.length && facts.height > viewport.height * 1.5) notes.push(`${tag} identical screenshots at ${stuck.join(", ")}: a pinned scroll stage may be stuck, or the page is shorter than it looks`);
  if (facts.groundIsPure) notes.push(`${tag} the page ground is pure black or white: a tinted ground (ink or paper) usually reads more designed`);
  if (name === "desktop" && original) {
    const invented = [...new Set(facts.pieces.filter((t) => { const n = norm(t).replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ""); return n.length > 2 && !original.corpus.includes(n); }))];
    const known = (h) => original.hrefs.has(h.replace(/\/+$/, "").replace(/#.*$/, ""));
    const unknownLinks = [...new Set(facts.hrefs.filter((h) => /^https?:/.test(h) && !h.startsWith(new URL(url).origin) && !known(h)))];
    const kept = original.blocks.filter((b) => facts.blocks.some((t) => norm(t) === norm(b) || norm(t).includes(norm(b))));
    report.fidelity = { inventedText: invented, unknownLinks, homeBlocksKept: kept.length, homeBlocksOriginal: original.blocks.length };
    if (invented.length) blocking.push(`text that is not on the original site (${invented.length}): ${invented.slice(0, 6).map((t) => `"${t.slice(0, 60)}"`).join(", ")}`);
    if (unknownLinks.length) blocking.push(`links the original site does not have: ${unknownLinks.slice(0, 5).join(", ")}`);
    notes.push(`kept ${kept.length} of ${original.blocks.length} text blocks of the original home (cutting is fine; check nothing important was lost)`);
  }
}
await browser.close();
server?.close();
if (!axePath) notes.push("accessibility not checked: run `npm i -D axe-core` in this folder and check again");
report.blocking = blocking; report.notes = notes;
writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 1));
console.log(`Screenshots and report.json in ${out}/. Look at every screenshot, desktop then mobile.\n`);
console.log(blocking.length ? `BLOCKING (${blocking.length}):\n${blocking.map((b) => `  - ${b}`).join("\n")}` : "Nothing blocking.");
if (notes.length) console.log(`\nNotes:\n${notes.map((n) => `  - ${n}`).join("\n")}`);
process.exit(blocking.length ? 1 : 0);
