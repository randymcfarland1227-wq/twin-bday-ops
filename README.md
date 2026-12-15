# Twin Bday Ops · Dec 27

Ideation, budget split calculator, itinerary builder, and ops checklist for **Randy & Riley's 26th Birthday (Dec 27, 2026)**.

## Features
- **Scenario Comparison:** Compare *The Hilton Anchor* (Richmond, VA), *The Hybrid Cabin* (Charlottesville / Blue Ridge, VA), *The Full Send* (Raleigh, NC), or add custom destination ideas.
- **Live Constraint Engine:** Toggle 2 vs 3 nights (Dec 26–28 vs Dec 26–29), lodging mode (`Hilton`, `Hybrid`, `Cabin`) with Hilton Friends & Family discount %, cat plan (`MoTown Sitter` vs `Cat to Bmore`), and guest counts (`Twins`, `Baltimore`, `Morgantown`, `Local`).
- **Transparent Cost Splits:** Automatically calculates lodging nights/rooms, Hilton savings, twins-only expenses, and per-person estimates for Twins, Overnight Friends, and Local Friends.
- **Interactive Itinerary & Ops Checklist:** Toggle/edit/add/drag-reorder itinerary items, track conditional ops tasks that react to your constraints, and copy a ready-to-send pitch for Riley or Partiful.
- **Zero-Build Static App:** Pure HTML, CSS, and ES Modules persisted in `localStorage`.

## Local Preview
```bash
python3 -m http.server 8080
```
Then open `http://localhost:8080`.

## Tests
```bash
node --test tests/calculator.test.mjs
```
