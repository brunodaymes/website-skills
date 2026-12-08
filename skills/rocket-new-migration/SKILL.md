---
name: rocket-new-migration
description: Move an app or website built on Rocket.new off the platform before it shuts down on December 31, 2026, exporting the code, data, assets and domain settings, redeploying on a host the user controls, and checking the new copy matches the live one. Use when the user mentions Rocket.new or Rocket (DhiWise) shutting down, needs to export, migrate, save or move a Rocket.new project, or asks where to host it next.
---

# Leave Rocket.new before it shuts down

Rocket.new (formerly DhiWise) announced it is closing. As reported in late November 2026: building and credit features
stopped after December 5; downloads, publishing, custom domains and GitHub sync stay available until the final shutdown
on **December 31, 2026**, when hosted sites, including those on custom domains, go offline. **Confirm the dates in the
user's own Rocket.new notice or account**, because reports differ on details.

Work in this order. Nothing on the old platform is touched until the new copy works.

## 1. Save everything now (today, not later)

- **Code:** download the project, and also push it to GitHub with the GitHub sync (two copies). For mobile apps, download the APK.
- **Data:** if the app uses a database or auth (often Supabase or Firebase underneath), note which project it is and whether
  the user owns it. If it was provisioned by Rocket, export the data (SQL dump or CSV per table) and the list of users.
- **Secrets:** list every environment variable and API key the app uses. Keys created inside Rocket may stop working: plan new ones.
- **Assets:** images, fonts, uploaded files.
- **Domain:** write down the current DNS records (A, CNAME, TXT, MX) before changing anything.
- **Proof of the current version:** if this skill's scripts are available (they need Playwright), capture the live site:
  `node <skill>/scripts/capture.mjs https://the-app.com live-capture --max 20 --images`.

## 2. Pick the new home (match the project, do not over-engineer)

- Static site or a front end that only calls APIs: Cloudflare Pages, Netlify or Vercel (free tiers are enough for most).
- Next.js with server code: Vercel, Netlify or Cloudflare.
- App with its own database: keep or move the database to Supabase or Neon, front end as above.
- Mobile app: the code goes to the user's own Expo or store accounts.

## 3. Redeploy and check before switching

1. Install and build locally from the downloaded code; fix missing env vars.
2. Deploy to a temporary address and test the real flows: sign up, log in, the main action, any payment in test mode.
3. Compare with the live version: `node <skill>/scripts/check.mjs https://temporary-address --capture live-capture --out check`.
   Fix broken images, failed requests and missing text or links.

## 4. Switch the domain and close

Lower the DNS TTL, keep email records unchanged, point the domain at the new host, confirm HTTPS and the real flows on
the real domain, then cancel the Rocket.new plan. Hand the user a short note: where the code lives, where it is hosted,
which keys were replaced, and what it costs per month.

If the user wants the app to look better while moving, the `redesign-existing-website` skill does both at once without
changing their text or links.
