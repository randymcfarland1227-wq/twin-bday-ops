# Randy & Riley turn 26

A birthday planner for **Sunday, December 27, 2026**, built so both twins can use it on a phone without any explaining.

Live: https://randymcfarland1227-wq.github.io/twin-bday-ops/

## Tabs
Each section is its own tab (bottom bar on phones, pill bar on desktop). Links like `#/money` open a tab directly.

- **Trip** — the invite card, then three poster cards (Richmond, Charlottesville cabin, Raleigh) with drive times for each twin, vibe meters and the price per friend. Each twin hearts one; when both match you can lock it in. "Side by side" compares them.
- **Crew** — friends from each city, nights, hotel / mix / cabin, the Hilton Friends & Family rate and the cat plan. Every price on every tab follows these.
- **Weekend** — day-by-day plan for the chosen trip. Switch off anything you'd skip and edit any price.
- **Money** — what each twin, each friend staying over and each local friend pays, how it adds up, and an invite text to copy.
- **To-dos** — ticks save on the phone; filter to Randy's or Riley's list. Extra to-dos appear when a choice needs them.

**Share plan** makes a link with hearts, settings, prices and ticks, so the other twin opens the same plan.

## Files
- `index.html`, `styles/app.css`, `src/app.js` — the page (plain HTML/CSS/JS, no build step)
- `src/icons.js`, `src/art.js` — line icons and the drawn trip posters
- `src/data.js` — the trip ideas and to-do templates (from `seedData.json`)
- `src/calculator.js` — cost math, covered by `tests/calculator.test.mjs`

## Local preview
```bash
python3 -m http.server 8080
node --test tests/calculator.test.mjs
```
