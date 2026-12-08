---
name: website-before-after
description: Build a before-and-after comparison page for a website redesign, with a drag slider at the same size on desktop and phone and both full pages side by side, ready to send to a client or post. Use when the user wants to show a client the old site next to the new one, compare a redesign, make a before/after, a redesign preview link, a mockup comparison or a portfolio case of a website makeover.
---

# Before and after, for a website redesign

Clients decide with their eyes. The strongest way to show a redesign is the old page and the new one at the **same size**,
with a slider, first on desktop and then on the phone, because that is where most of their visitors are.

The script is in `scripts/` next to this file and needs Playwright (`npm i -D playwright && npx playwright install chromium`).

## Make it

```bash
node <skill>/scripts/before-after.mjs https://current-site.com ./new-site/index.html --out before-after --title "Business Name"
```

- The first address is the current site; the second is the new version (a URL, an `index.html` or a folder).
- It writes `before-after/index.html` and the pictures: the first screen of each version at 1440x900 and 390x844 with a
  slider, then both whole pages side by side. Everything is in that one folder, and the page is marked `noindex`.

## Before you send it

1. Open the page and drag both sliders. The two versions must line up at the same size; if the new one is still loading
   (fonts, photos), run the script again.
2. Check the new version first (the `redesign-existing-website` skill has a full checker): a before/after that shows a broken
   phone layout loses the client.
3. Host the folder anywhere static (Cloudflare Pages, Netlify, GitHub Pages, any server) and send the link. Keep it private:
   it stays out of search engines, and only people with the link see it.

## What to write with the link

Three short lines work better than a pitch: what you changed (one line), what stayed theirs (their words, photos and links),
and the one thing to look at on the phone. Never claim results you cannot show (no "doubles your sales").
