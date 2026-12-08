---
name: website-migration
description: Migrate a website from Wix, Squarespace, Weebly, WordPress, Webflow, GoDaddy or any builder to a fast static site the owner controls, keeping every page, text, image, link and URL, then prove nothing was lost and switch the domain safely. Use when the user wants to move, migrate, export, transfer or leave a website builder or host, replatform a site, or keep a site alive when its platform shuts down.
---

# Migrate a website without losing anything

A migration succeeds when visitors and search engines notice nothing broke: same pages, same addresses, same words,
same images, faster. It fails on the details: a page nobody remembered, an address that changed, a form that stopped
sending, a domain switched before the new site was ready.

Scripts in `scripts/` need Playwright (`npm i -D playwright && npx playwright install chromium`).

## 1. Inventory before touching anything

```bash
node <skill>/scripts/capture.mjs https://the-site.com site-capture --max 60 --images
```

From `site-capture/site.json`, write the list of pages with their exact path. Add what a crawl cannot see: the
`sitemap.xml` (open it), pages only linked from emails or ads, PDFs, forms, booking or shop widgets, analytics and pixels,
and email (MX records) on the same domain. Ask the user only about what you cannot find.

## 2. Export what the platform gives you

Use the platform's own export first (WordPress XML, Squarespace export, Webflow code export, Wix has none for code).
Images come from `site-capture/images/` when there is no export. Keep the original file names when you can.

## 3. Rebuild

- **Same paths.** `/about-us` stays `/about-us` (or gets a 301 redirect, listed in a `_redirects` file).
- **Same text and links**, literal. Improve the layout only if the user asked; the `redesign-existing-website` skill
  has the rules for doing both at once.
- **Forms:** a static site needs a form backend (Formspree, Web3Forms, Basin, or the host's own forms). Send a test message.
- **Widgets** (booking, maps, video, shop): keep the original embed code from the provider.
- **SEO:** each page keeps its title and meta description; add `sitemap.xml`, `robots.txt` and a 404 page.

## 4. Prove nothing was lost

Deploy to a temporary address first, then for each important page:

```bash
node <skill>/scripts/check.mjs https://temporary-address.pages.dev/about-us --capture site-capture --out check-about
```

Fix every blocking item: sideways scroll, broken images, failed requests, text or links that are not on the original.
Compare the page list: every original path answers 200 or redirects.

## 5. Switch the domain safely

1. Lower the DNS TTL to 300 seconds a day before.
2. Keep the email records (MX, SPF, DKIM) exactly as they are.
3. Point the domain at the new host, wait for HTTPS, and check the live pages again.
4. Keep the old platform active for a week, then cancel it.
5. Hand over: where the site lives, how to edit it, the redirects, the form backend and what it costs per month.
