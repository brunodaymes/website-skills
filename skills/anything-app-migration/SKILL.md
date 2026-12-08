---
name: anything-app-migration
description: Migrate an app or website built with the Anything AI app builder before its shutdown (editor closed December 11, 2026, hosting off January 4, 2027, data deleted March 4, 2027), exporting code, database, assets, secrets and domain, redeploying on a host the user controls and checking it matches the live version. Use when the user mentions Anything (anything.com, the AI app builder) shutting down, or needs to export, migrate, save or move an Anything project.
---

# Leave Anything before the deadlines

Anything, the AI app builder, announced it is shutting down. As reported in December 2026: the editor switches off on
**December 11, 2026**, hosting stops on **January 4, 2027**, and projects, databases, assets and secrets that were not exported
are **permanently deleted on March 4, 2027**. Anything offers an export tool and points users to Replit. **Confirm the dates
and any domain-transfer deadline in the user's own Anything account or emails**: reports differ on details.

## 1. Export first, decide later

- Use Anything's export tool for the code. Push it to the user's own GitHub as a second copy.
- Export the **database** (every table) and the **list of users**, and note how auth works so users can log in after the move.
- List every **secret and environment variable**; keys owned by Anything will not move. Plan new ones.
- Download **assets** (images, uploads, fonts).
- Write down the **domain's DNS records** and start any domain transfer early.
- If this skill's scripts are available (they need Playwright), capture the live app's public pages as proof of the current
  version: `node <skill>/scripts/capture.mjs https://the-app.com live-capture --max 20 --images`.

## 2. Choose where it goes

- Replit, as Anything suggests, if the user wants the closest experience.
- Otherwise match the project: static or front end only on Cloudflare Pages, Netlify or Vercel; server code on Vercel or
  Netlify; database on Supabase or Neon.

## 3. Rebuild, test, compare

1. Build locally from the export, restore the database into the new provider, set the new secrets.
2. Deploy to a temporary address and test the real flows (sign up, log in, the main action, payments in test mode).
3. Compare public pages with the live version: `node <skill>/scripts/check.mjs https://temporary-address --capture live-capture --out check`.

## 4. Switch before January 4

Lower DNS TTL, keep email records, point the domain, confirm HTTPS and the flows on the real domain. Hand over a short
note: where the code, data and hosting live now, which keys changed, and the monthly cost.

To make it look better in the same move, use the `redesign-existing-website` skill: it keeps the text and links exactly.
