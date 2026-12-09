# Cold Calling Playbook — Interactive Canvas

An infinite-canvas web app for the Cold Calling Playbook training manual.
One large canvas holds all 8 parts, the 33 real calls on a ring, and the
8 practice drills. Tap a node to open its card. Every card shows the exact
document text and a source reference.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
```

Production:

```bash
npm run build
npm run start      # http://localhost:3000
npm run start -- -p 3100
```

## Verify

```bash
npm run lint
npm run build
```

## Content source

The source of truth is the Markdown manual in `docs/`:

```
docs/Cold Calling Playbook — Sales Team Training Manual.md
```

Regenerate the app content file after any manual edit:

```bash
py -3 scripts/build-content.py
```

This writes `src/lib/content.json` with exact text blocks:
8 steps, 10 principles, 13-row objection table, 8 recipes,
37 phrases in 6 categories, 12 do/don't pairs, 33 calls,
8 drills, and the Part 8 reference sections.

## How it works

- **Canvas 2D** draws the dot grid, rings, tick segments, spokes,
  connection lines, and node circles. Tick segment angles match the
  line count of each call in the manual.
- **DOM labels** stay sharp at every zoom level and follow the camera.
- **Custom camera**: drag to pan, pinch or wheel to zoom toward the
  pointer, animated travel between Fit, Region, and Card views.
- **React cards** show full document text with source references:
  desktop anchored cards with a connector line, mobile bottom sheets.
- **Keyboard**: Tab through nodes in document order, Enter opens,
  Escape closes, arrow keys move the camera or change cards.
- **Exercises** sit inside part panels: step ordering (Part 1),
  scenario choices (Parts 2, 3, 5, 8), phrase categories (Part 4),
  end-state matching (Part 6), and Practice mode reveal (Part 7).
- **Theme** dark/light with device-local choice. **Print** prints
  Part 8 only. **Help** lists gestures and the front matter text.
- Part 7 cards carry a **New practice text** badge. Part 6 dialogue
  stays unshortened and unmerged.

## Stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Canvas 2D.
No backend, no database, no login. Content ships as static data.
