#!/usr/bin/env node
// Capture an existing website as material for a faithful redesign: the text of every page (as visible blocks),
// the real links and actions, the images with their natural size, the brand (colors, fonts, logo) and full-page
// screenshots at desktop (1440) and phone (390) width.
//
// Usage: node capture.mjs <url> [outDir=site-capture] [--max 12] [--images] [--no-shots]
// Output: <outDir>/site.json, <outDir>/shots/<page>-1440.png and -390.png, <outDir>/images/ (with --images)
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

let chromium;
try { ({ chromium } = await import("playwright")); } catch {
  console.error("Playwright is missing. Run: npm i -D playwright && npx playwright install chromium");
  process.exit(2);
}

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(`--${n}`);
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const pos = argv.filter((a, i) => !a.startsWith("--") && !(i > 0 && argv[i - 1] === "--max"));
if (!pos[0]) { console.error("usage: node capture.mjs <url> [outDir] [--max 12] [--images] [--no-shots]"); process.exit(2); }
const start = new URL(/^https?:\/\//.test(pos[0]) ? pos[0] : `https://${pos[0]}`);
const out = pos[1] ?? "site-capture", max = Number(opt("max", 12));
mkdirSync(join(out, "shots"), { recursive: true });

const SKIP = /\.(pdf|jpe?g|png|gif|webp|svg|zip|mp4|mov|mp3|docx?|xlsx?)$/i;
const host = (u) => u.hostname.replace(/^www\./, "");
const slug = (u) => (u.pathname.replace(/\/+$/, "").replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "home").slice(0, 60);

/** Runs inside the page: visible leaf text blocks, links, images and the brand. */
function extract() {
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
  const norm = (t) => (t || "").replace(/\s+/g, " ").trim();
  const BLOCK = "h1,h2,h3,h4,h5,h6,p,li,blockquote,figcaption,td,th,dt,dd,label,button,a,summary,address,small";
  const blocks = [];
  for (const el of document.querySelectorAll(BLOCK)) {
    if (!vis(el) || el.querySelector(BLOCK)) continue; // only leaf blocks: no text counted twice
    const t = norm(el.innerText);
    if (t && t.length > 1 && !blocks.some((b) => b.text === t)) blocks.push({ tag: el.tagName.toLowerCase(), text: t });
  }
  // text that sits in plain divs and spans (counters, badges, labels) outside any text block
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    const el = n.parentElement;
    if (!el || el.closest(BLOCK) || ["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"].includes(el.tagName) || !vis(el)) continue;
    const t = norm(el.innerText);
    if (t && t.length > 0 && !blocks.some((b) => b.text === t)) blocks.push({ tag: el.tagName.toLowerCase(), text: t });
  }
  // dropdown menus are hidden until hovered: their labels are still real text of the site
  for (const a of document.querySelectorAll("header a, nav a")) { const t = norm(a.textContent); if (t && !vis(a) && !blocks.some((b) => b.text === t)) blocks.push({ tag: "menu", text: t }); }
  const links = [...document.querySelectorAll("a[href]")].filter(vis).map((a) => ({ text: norm(a.innerText) || a.getAttribute("aria-label") || "", href: a.href, inNav: Boolean(a.closest("header,nav")) }));
  const images = [...document.images].filter((i) => i.naturalWidth > 0).map((i) => ({ src: i.currentSrc || i.src, alt: i.alt || "", width: i.naturalWidth, height: i.naturalHeight, shownWidth: Math.round(i.getBoundingClientRect().width) }));
  const cs = (sel, p) => { const el = document.querySelector(sel); return el ? getComputedStyle(el)[p] : null; };
  const logo = [...document.querySelectorAll("header img, [class*=logo] img, img[alt*=logo i], img[src*=logo i]")].map((i) => i.currentSrc || i.src)[0] ?? null;
  return {
    title: document.title, description: document.querySelector('meta[name="description"]')?.content ?? "", lang: document.documentElement.lang || "",
    headings: [...document.querySelectorAll("h1,h2,h3")].filter(vis).map((h) => ({ level: Number(h.tagName[1]), text: norm(h.innerText) })),
    blocks, links, images,
    brand: { background: cs("body", "backgroundColor"), text: cs("body", "color"), headingFont: cs("h1,h2", "fontFamily"), bodyFont: cs("body", "fontFamily"), buttonBackground: cs("a[class*=btn],a[class*=button],button", "backgroundColor"), logo },
  };
}

async function scrollAll(page) { // lazy images and reveal effects load only when scrolled into view
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += Math.round(innerHeight * 0.8)) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); });
  await page.waitForTimeout(400);
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36" });
const page = await ctx.newPage();
const queue = [start.href], seen = new Set(), pages = [];
while (queue.length && pages.length < max) {
  const u = new URL(queue.shift()); u.hash = ""; u.search = "";
  if (seen.has(u.href)) continue;
  seen.add(u.href);
  try {
    const res = await page.goto(u.href, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
    if (!res || res.status() >= 400) { console.log(`skip ${u.href} (${res?.status() ?? "no response"})`); continue; }
    const final = new URL(page.url()); final.hash = ""; final.search = "";
    if (host(final) !== host(start) || pages.some((p) => p.url === final.href)) continue; // a redirect can land on a page already captured
    seen.add(final.href);
    await scrollAll(page);
    await page.waitForTimeout(1500); // counters and reveal effects finish after they come into view
    const data = await page.evaluate(extract);
    const name = slug(final);
    if (!flag("no-shots")) {
      await page.screenshot({ path: join(out, "shots", `${name}-1440.png`), fullPage: true });
      await page.setViewportSize({ width: 390, height: 844 });
      await scrollAll(page);
      await page.screenshot({ path: join(out, "shots", `${name}-390.png`), fullPage: true });
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    pages.push({ url: final.href, slug: name, ...data });
    console.log(`page ${pages.length}: ${final.href} (${data.blocks.length} text blocks, ${data.images.length} images)`);
    // nav links first, then the rest, same site only
    const next = [...data.links.filter((l) => l.inNav), ...data.links.filter((l) => !l.inNav)].map((l) => { try { return new URL(l.href); } catch { return null; } })
      .filter((x) => x && /^https?:$/.test(x.protocol) && host(x) === host(start) && !SKIP.test(x.pathname));
    for (const x of next) { x.hash = ""; x.search = ""; if (!seen.has(x.href) && !queue.includes(x.href)) queue.push(x.href); }
  } catch (e) { console.log(`skip ${u.href} (${e.message.split("\n")[0]})`); }
}

if (flag("images")) {
  mkdirSync(join(out, "images"), { recursive: true });
  const all = new Map();
  for (const p of pages) for (const i of p.images) if (i.width >= 200 && !all.has(i.src)) all.set(i.src, i);
  let n = 0;
  for (const [src, i] of all) {
    try {
      const r = await ctx.request.get(src, { timeout: 20000 });
      if (!r.ok()) continue;
      const ext = (r.headers()["content-type"] ?? "").split("/")[1]?.split(";")[0]?.replace("jpeg", "jpg") || "img";
      const file = `img-${String(++n).padStart(3, "0")}.${ext}`;
      writeFileSync(join(out, "images", file), await r.body());
      i.file = `images/${file}`;
    } catch { /* image not downloadable: keep its URL only */ }
  }
  for (const p of pages) for (const i of p.images) { const f = all.get(i.src)?.file; if (f) i.file = f; }
  console.log(`downloaded ${n} images`);
}

await browser.close();
writeFileSync(join(out, "site.json"), JSON.stringify({ url: start.href, capturedAt: new Date().toISOString(), pages }, null, 1));
console.log(`\nCaptured ${pages.length} page(s) into ${out}/site.json${flag("no-shots") ? "" : ` and ${out}/shots/`}.`);
