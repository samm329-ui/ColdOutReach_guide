<div align="center">

# 📞 Cold Calling Playbook

### *Interactive Knowledge Canvas*

**The complete sales training manual — 8 parts, 33 real calls, and 8 practice drills — mapped onto one explorable canvas.**

Tap any node to fly the camera to it and read the exact document text, with its source reference.

![Next.js](https://img.shields.io/badge/Next.js-16.5.1-000000?style=for-the-badge&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19.3.1-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

</div>

| **8** Parts | **33** Real Cold Calls | **8** Rejection Drills | **37** Phrases | **10** Core Principles | **12** Do / Don't Pairs |
|:---:|:---:|:---:|:---:|:---:|:---:|

---

## 🖼️ The Canvas at a Glance

![Overview — the complete map: sidebar navigation, the Part 1 eight-step arc, six flanking part cards, and the Part 6 ring of 33 real calls around a central hub](docs/images/overview-fit.png)

> **Overview (Fit view).** Everything in the manual lives on one canvas: the Part 1 call arc across the top, Parts 2–5, 7 and 8 as flanking cards, and Part 6 — all 33 real calls — as a ring of labelled markers (`C01`–`C33`) around the central hub. The sidebar jumps to any part; the pill at the top reads **8 PARTS • 33 CALLS • 8 DRILLS**.

## ✨ What Is This?

The **Cold Calling Playbook** is an interactive web app built from the *Sales Team Training Manual*. Instead of paging through a long document, the whole manual is laid out as a spatial map you can pan, zoom, rotate, search, and read card-by-card — every card showing the **verbatim document text** and where it came from.

There is no backend, no database, and no login. All content ships as static data generated from the manual.

---

## 📖 Reading a Card

![Part 2 — Core Principles selected: the camera has flown to the glowing card, and the reading panel lists the ten principles with a DOCUMENT TEXT badge and a verbatim-source footer](docs/images/selected-card-part2.png)

> **Selected card (Part 2 — Core Principles).** Selecting a node animates the camera to its region, highlights the card with a travelling gold border-light, and opens the reading panel. Badges tell you what kind of text you're reading — `DOCUMENT TEXT`, `REAL CALL`, or `NEW PRACTICE TEXT` — and the footer cites the source (*Part 2 · Verbatim Playbook Source*).

---

## 🗂️ What's Inside — The 8 Parts

| Part | Title | Contents |
|:---:|---|---|
| **1** | Anatomy of a Cold Call | The 8-step structure on an arc — Open → Hook → Qualify → Discover → Value → Handle Objection → Close → Next Step — plus the golden rule and outcomes. Ends with a step-ordering exercise. |
| **2** | Core Principles | 10 habits that recur across all 33 calls — *"Give Them a Reason to Stay in the First Ten Seconds"*, *"Admit It's a Cold Call"*, *"Ask. Then Ask Again."* … |
| **3** | Objection & Rejection Playbook | 8 response recipes (**A–H**) and a 13-row reference table (*Hear / Do / Key Line / Calls*). |
| **4** | Phrase Bank | 37 phrases in 6 categories — Openers, Hooks, Discovery, Value, Closes, Exits — each cross-linked to the real calls it appears in, with copy-to-clipboard. |
| **5** | Do's and Don'ts | 12 practical do/don't pairs, a coaching note, and a pre-call checklist. |
| **6** | Real Cold Calls | **33 real calls** (`C01`–`C33`) on the ring. Full, unshortened dialogue in `YOU SAY` / `THEY SAY` turns, post-call reflection, and outcome — never merged or abbreviated. Ends with a call-identification exercise. |
| **7** | Rejection Drills | 8 practice scenarios (**A–H**) written for this playbook — every drill card carries a **NEW PRACTICE TEXT** badge. Practice Mode reveals them step-by-step. |
| **8** | One-Page Reference | 8 quick-reference cards (`S1`–`S8`) linked back to the Part 1 steps, 8 objects, and 8 rules — designed to sit beside the phone during a calling block. |

---

## 🎛️ Features

### 🧭 Canvas & Camera
- **Animated camera flights** — smootherstep-eased travel between **Fit** (whole map), **Region** (one part), **Connections**, and **Drills** views; zoom animates in log-space so zoom + pan always move together.
- **Gestures** — drag to pan, mouse-wheel / trackpad-pinch to zoom *toward the pointer*, two-finger pinch on touch, double-click empty canvas (or press `0`) to reset to Fit, and **drag inside the call-ring band to rotate the wheel** with flick inertia.
- **Hover storytelling** — hovering a call lights up its ring bars, hub spoke, cross-part arcs, and recipe chords; hovering other nodes shows a detail pill.
- **Idle demoscene** — when untouched, the canvas cycles soft card glows and demonstrates connections one at a time (stops instantly on interaction).
- **Back to Map** restores the *exact* camera pose you left from — not a generic reset.

### 🔍 Search, Help & Navigation
- **Search** (`⌘K` / `Ctrl+K`) across parts, calls, phrases, and drills — filters: *All / Parts / Calls / Phrases / Drills*, with curated quick-jumps.
- **Sidebar** with all 8 parts (tablet gets an overlay drawer); **Help** modal explains the gestures and the three kinds of source text.
- **Related Content** — every card links to genuinely related nodes (65 cross-part connections: recipe→call, phrase→call, principle→call, Part 8→step).

### 🏋️ Exercises (inside the part panels)
| Part | Exercise |
|:---:|---|
| 1 | Put the 8 call stages back in order, then check |
| 2 · 3 · 4 · 5 · 7 | One-question scenario quizzes with instant correct/wrong feedback and a source citation |
| 6 | Call identification — match the end-state quote to its call |
| 7 | **Practice Mode** reveal — step through the drill, or *Read All* |

### 📱 Mobile & Portrait
- A purpose-built phone shell: **Map → Focused Region → Detail Sheet** (sheet snaps to peek / 80% / full; pull down or tap the handle to dismiss; device Back unwinds the stack the same way).
- In portrait, `PortraitNodes` rearranges the parts as compact radial nodes around the unchanged call ring; tapping a child pill opens its sheet directly.
- Bottom dock with **Fit**, **Connections**, **Drills**, and `−` / zoom % / `+` controls.

### ♿ Accessibility & Polish
- Full keyboard support: `Tab` through nodes in document order, `Enter`/`Space` to open, `←`/`→` to move between cards, `+`/`−` to zoom, `Esc` to close top-most layer first.
- Visible gold focus rings (including on SVG nodes), `prefers-reduced-motion` support, and ambient motion pauses when the tab is hidden.
- A single midnight-navy + gold design system (Cormorant Garamond display serif, Inter UI, Geist Mono labels), dark theme throughout.

---

## 🚀 Quick Start

**Prerequisites:** Node.js 24 recommended (Next.js 16 accepts `^20.19 || ^22.13 || >=24`) · Python 3 only if you regenerate content.

```bash
npm install
npm run dev            # http://localhost:3000
```

Production:

```bash
npm run build
npm run start          # http://localhost:3000
npm run start -- -p 3100   # custom port (3100 is what the screenshot scripts expect)
```

## ✅ Verify

```bash
npm run lint     # ESLint (Next core-web-vitals + TypeScript)
npm test         # pure-Node camera/geometry assertion harness (scripts/test-camera.mjs)
npm run build    # production build + type-check (strict TypeScript)
```

## 📝 Content Pipeline

The **Markdown manual is the single source of truth**:

```
docs/Cold Calling Playbook — Sales Team Training Manual.md
        │
        ▼  py -3 scripts/build-content.py        (Python stdlib only)
src/lib/content.json                              (generated — do not hand-edit)
        │
        ▼
src/lib/model.ts  →  typed content, 97-node graph, 175 links
src/lib/relationships.ts  →  65 cross-part connections, 87-entry search index
```

After editing the manual, regenerate and check the printed counts:

```bash
py -3 scripts/build-content.py
```

> ⚠️ The builder parses the manual by **fixed line ranges**, so large restructures of the manual may need matching updates in `scripts/build-content.py`. It prints a `CALL WARN` if any call is missing its dialogue blocks, end state, or *use it when* line.

Generated content: 8 steps · 10 principles · 13-row objection table · 8 recipes · 37 phrases in 6 categories · 12 do/don't pairs · 33 calls (421 dialogue blocks) · 8 drills · Part 8 reference sections.

## 🏗️ How It Works

- **SVG canvas + DOM labels** — the map (dot grid, rings, tick bars, spokes, routed connection arcs) is one shared SVG world; sharp HTML labels and cards follow the same camera. Each call's ring bars are sized from its length in the manual.
- **Pure camera math** (`src/lib/camera.ts`) — zoom-at-pointer anchoring, clamped zoom range, log-space interpolation, frame-rate-independent damping; unit-tested by `npm test`.
- **Deterministic layout** (`src/lib/geometry.ts`) — wide composition (Part 1 arc, six flanking cards, central hub) and portrait composition share one world/camera; connection lines route along the ring orbit and merge collinearly into each call's spoke — never a straight line through the hub.
- **Motion tokens** (`src/lib/motion.ts`) — every duration/easing lives here (camera flights 650–800 ms, smootherstep quintic).
- **React reading panel** (`ContextPanel`) — desktop side panel with connector line to the canvas node; mobile bottom sheet with the same content and a source badge on every view.

## 🗂️ Project Structure

```
├── docs/
│   ├── Cold Calling Playbook — Sales Team Training Manual.md   # source of truth
│   ├── design-references/                                       # 3 canvas/UI board .webp references
│   └── images/                                                  # README screenshots
├── scripts/
│   ├── build-content.py     # manual .md → src/lib/content.json
│   ├── test-camera.mjs      # npm test — camera/geometry assertions
│   ├── shoot.mjs            # CDP screenshot suite (24 captures)
│   ├── shoot-hover.mjs      # CDP hover captures (calls 10/12/30)
│   └── shoot-rotate.mjs     # CDP wheel-rotation capture
├── src/
│   ├── app/                 # page.tsx (orchestrator) · layout.tsx · globals.css
│   ├── components/          # KnowledgeCanvas · ContextPanel · Sidebar · TopBar
│   │                        # MobileShell · PortraitNodes · SectionMotifs
│   │                        # SearchModal · HelpModal · PlaybookIcons
│   └── lib/                 # camera · geometry · motion · model · relationships · content.json
├── artifacts/screenshots/   # screenshot output (created at runtime)
└── package.json · next.config.ts · tsconfig.json · eslint.config.mjs
```

## 📸 Screenshot Scripts

Raw Chrome DevTools Protocol drivers — no Playwright/Puppeteer. Launch Chrome with `--remote-debugging-port=9333`, serve the app on port **3100**, then:

```bash
node scripts/shoot.mjs            # full suite → artifacts/screenshots/after/
node scripts/shoot-hover.mjs      # call-hover captures
node scripts/shoot-rotate.mjs     # wheel-rotation capture
```

(The two images at the top of this README were captured the same way, at 1440 × 900, from the current build.)

## 🧰 Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16.5.1 · React 19.3.1 · React DOM 19.3.1 |
| Language | TypeScript 5 (strict, `noEmit`), `@/*` → `./src/*` |
| Styling | Tailwind CSS 4.3.3 (+ Turbopack plugin) · custom `pb-*` component CSS |
| Rendering | SVG canvas + DOM overlays · Google Fonts (Cormorant Garamond, Inter, Geist Mono) |
| Tooling | ESLint 10 (flat config) · Node test harness · Python content builder |
| Runtime | Static content only — **no backend, no database, no login** |

---

<div align="center">

**Cold Calling Playbook — Interactive Knowledge Canvas**
*8 Parts · 33 Real Calls · 8 Drills*

Every card shows the exact document text, every line traceable to its source in the manual.

</div>
