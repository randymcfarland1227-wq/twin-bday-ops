# Randy & Riley turn 26 🎂

A birthday planner for **Sunday, December 27, 2026**, built so both twins can use it on a phone without any explaining.

Live: https://randymcfarland1227-wq.github.io/twin-bday-ops/

## How it works
1. **Pick the trip.** Three postcard cards (Richmond, Charlottesville cabin, Raleigh) with drive times for each twin, vibe meters, and the price per friend. Each twin taps a heart; when both pick the same one you can lock it in. An "At a glance" table compares them side by side.
2. **Who's coming & how.** Nights, friends from each city, hotel / mix / cabin, the Hilton Friends & Family rate, and the cat plan. Every price on the page updates as you change these.
3. **The weekend.** Day-by-day plan for any trip. Turn off anything you'd skip and tap "change" to enter a real price.
4. **What it costs each person.** The per-person split for the twins, friends staying over and local friends, a plain-language "how we got these numbers", and an invite text ready to copy.
5. **To-do list.** Ticks save on your phone. Filter to Randy's or Riley's list. Extra to-dos appear automatically when a choice needs them (cabin deposits, cat sitter, Hilton rate).

**Share this plan** (bottom of the page) makes a link with your hearts, settings, price changes and ticks, so the other twin opens exactly the same plan.

## Files
- `index.html`, `styles/app.css`, `src/app.js` — the page (plain HTML/CSS/JS, no build step)
- `src/data.js` — the trip ideas and to-do templates (from `seedData.json`)
- `src/calculator.js` — cost math, covered by `tests/calculator.test.mjs`

## Local preview
```bash
python3 -m http.server 8080
node --test tests/calculator.test.mjs
```
