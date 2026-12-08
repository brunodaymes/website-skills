# Website Skills

**Agent skills for websites that already exist: redesign them, migrate them, and show the client the before and after.**

Most website skills build a new site from a prompt. Real work usually starts from a site that is already live, with its own
words, photos, links and customers. These skills capture that site, rebuild it with the business's real material (no invented
text, no broken links), check every scroll position on desktop and phone, and produce a before/after page you can send to the client.

Works with Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Windsurf and other [Agent Skills](https://agentskills.io) clients.

## Install

```bash
# all skills
npx skills add brunodaymes/website-skills

# or one
npx skills add brunodaymes/website-skills --skill redesign-existing-website
```

In Claude Code you can also add it as a plugin marketplace: `/plugin marketplace add brunodaymes/website-skills`.

## Skills

| Skill | Use when |
|---|---|
| [`redesign-existing-website`](skills/redesign-existing-website/SKILL.md) | Redesign, modernize or refresh a site from its URL, keeping the real text, links, photos and brand |
| [`website-before-after`](skills/website-before-after/SKILL.md) | Show a client the old site and the new one at the same size, with a slider, desktop and phone |
| [`website-migration`](skills/website-migration/SKILL.md) | Move a site off Wix, Squarespace, Weebly, WordPress or Webflow without losing pages, URLs or forms |
| [`website-proposal`](skills/website-proposal/SKILL.md) | Write a redesign proposal that shows the client their own site, the concept and clear price options |
| [`rocket-new-migration`](skills/rocket-new-migration/SKILL.md) | Get a Rocket.new project out before the December 31, 2026 shutdown |
| [`anything-app-migration`](skills/anything-app-migration/SKILL.md) | Get an Anything app out before hosting stops on January 4, 2027 |
| [`restaurant-website`](skills/restaurant-website/SKILL.md) | A restaurant, cafe or bar site with menu, hours, location and booking up front |
| [`redesenhar-site`](skills/redesenhar-site/SKILL.md) | Redesenhar ou modernizar um site em português, com o texto e os links reais do negócio |

## The scripts

Each skill ships the same three small scripts (Node 18+, Playwright: `npm i -D playwright && npx playwright install chromium`):

- `capture.mjs <url>`: the current site's pages, visible text, links, images with their natural size, brand colors and fonts,
  and full-page screenshots at 1440 and 390.
- `check.mjs <page> --capture site-capture`: screenshots at 0, 25, 50, 75 and 100% of the scroll on desktop and phone, and a list of
  what blocks delivery: sideways scroll, broken images, console errors, failed requests, fonts that did not load, blurry upscaled
  photos, text that is not on the original site, links the original does not have, and accessibility issues (with `axe-core` installed).
- `before-after.mjs <old-url> <new-page>`: a self-contained before/after page with sliders, marked `noindex`.

## Principles

- **The client's words stay theirs.** Text is cut, never rewritten or invented. No made-up numbers, reviews or awards.
- **Every link is real.** Every photo is shown at or below its natural size.
- **Checked where it changes**, all the way down the scroll, on the phone too. Never "checked visually" when it was not.

## License

MIT. Made by [Bruno Daymes](https://brunodaymes.com), who redesigns websites for small businesses.

**Rather have it done for you?** Send your website at [studio.brunodaymes.com](https://studio.brunodaymes.com/?ref=website-skills) and get a concept of your new homepage, free.
