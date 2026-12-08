---
name: website-proposal
description: Write a website redesign proposal for a client from their current site, with what is wrong today (shown, not claimed), the redesign concept, scope, timeline, price options and next step, honest and ready to send. Use when the user is a freelancer, designer or agency preparing a proposal, quote, pitch or offer for a client's website redesign, landing page or website project.
---

# Website redesign proposal

The proposals that win show the client their own site, then a better version of it, then a clear choice. The ones that lose
are long, generic and full of claims nobody can check. Keep it to one page the client can read on a phone.

## 1. Look at their site with evidence

Capture it (if `redesign-existing-website` or this skill's `scripts/capture.mjs` is available):

```bash
node <skill>/scripts/capture.mjs https://client-site.com site-capture --max 6
```

Write at most five findings, each one something the client can see for themselves in a screenshot: the phone layout
breaks, the main button is below the first screen, the photos are blurry, the text is hard to read, the menu hides the
booking link. Attach the screenshot. No made-up statistics ("you are losing 40% of visitors").

## 2. Show, do not describe

The strongest proposal includes a concept of their own homepage. If you made one, link the before/after page
(`website-before-after` skill). If you did not, describe the one idea in two lines and why it fits this business.

## 3. The proposal (structure)

1. **Their goal** in their words (one line).
2. **What we saw** (the findings, with screenshots).
3. **The concept** (the link or the two lines).
4. **Scope:** pages, what is kept (their text, photos, links), what is included (phone layout, speed, basic SEO,
   contact form, analytics), what is not (copywriting, photo shoots, shop) unless priced.
5. **Timeline** in working days, starting when you receive access and content.
6. **Price options**, two or three: a fixed price for the redesign, and optionally a monthly plan that includes hosting
   and small edits. State currency, payment terms and how many rounds of changes.
7. **Next step:** one action (reply "yes", pay the deposit link, book a 15-minute call).

## Rules

- Every claim about their site is shown, not asserted. Never invent testimonials, results or past clients.
- Use the client's language (their country's language and currency).
- Keep it under 400 words plus the pictures.
