---
name: restaurant-website
description: Design or redesign a restaurant, cafe, bar or bakery website from its current site or Google listing, with the menu, hours, location, reservations and ordering front and center, real photos and text, built fast and mobile-first, and checked on desktop and phone. Use when the user asks for a restaurant website, a cafe or bar site, a menu page, or to redesign or modernize a restaurant's website.
---

# Restaurant website

People open a restaurant site on their phone, usually on the way or deciding where to go. They want five things in seconds:
**is it open now, where is it, what is on the menu, how do I book or order, and does the food look good.** Everything else
is secondary. Most restaurant sites bury the menu in a PDF and the hours in the footer.

Scripts in `scripts/` need Playwright (`npm i -D playwright && npx playwright install chromium`).

## 1. Gather the real material

If there is a current site: `node <skill>/scripts/capture.mjs https://the-restaurant.com site-capture --max 10 --images`.
Also use what the user gives you: the menu (text, not just a PDF), hours, address, phone, booking and delivery links,
and photos. Never invent dishes, prices, reviews or awards.

## 2. The first screen (phone first)

- The name, one line that says what kind of place it is (from their own text), and the **two main actions** as buttons:
  reserve (their booking link) and order or call (their delivery link or `tel:`).
- **Open now / closed** with today's hours, and the neighborhood or street, visible without scrolling.
- One strong photo of the food or the room. Only their photos, never stretched beyond natural size.

## 3. The page

1. **Menu as real text** (searchable, translatable, readable on a phone): sections, dishes, short descriptions, prices
   exactly as given. Keep the PDF only as an extra link.
2. **Hours and location:** the full week, holidays if given, the address with a map link, parking or transit if they wrote it.
3. **Booking and ordering:** their real links only (OpenTable, Resy, Toast, iFood, Uber Eats, WhatsApp). No fake forms.
4. **The room and the food:** a small gallery from their photos.
5. **Private events or catering**, only if they offer it.
6. **Footer:** phone, address, hours again, social links.

Add `Restaurant` structured data (JSON-LD) with name, address, phone, hours, menu URL and price range when known.

## 4. Style and rules

Warm tinted grounds (paper or ink, never pure white or black), the restaurant's own colors and one accent on the booking
button, type with character for the name and a very readable face for the menu. Text literal from their material,
links real, one `<h1>`, motion only within `prefers-reduced-motion: no-preference`, nothing scrolls sideways at 390px.

## 5. Check and show

`node <skill>/scripts/check.mjs index.html --capture site-capture --out check`, then look at every screenshot on the phone:
can you see "open now", the address and the two buttons on the first screen? Then
`node <skill>/scripts/before-after.mjs https://the-restaurant.com index.html --title "Restaurant name"` to show the owner.
