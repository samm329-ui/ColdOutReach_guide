import { content } from "./model";

export type ViewMode = "fit" | "region" | "connections" | "drills";

/** Map composition mode: desktop/tablet landscape composition ("wide") vs the
 *  portrait phone composition ("portrait" — same world, same ring, same
 *  camera model; only the arrangement of the eight part nodes changes). */
export type MapLayoutMode = "wide" | "portrait";

export interface WorldPoint {
  x: number;
  y: number;
}

export interface CardRect {
  cx: number;
  cy: number;
  w: number;
  h: number;
}

export const STAGE_SHORT_LABELS: readonly string[] = [
  "Open",
  "Hook",
  "Qualify",
  "Discover",
  "Value",
  "Handle Objection",
  "Close",
  "Next Step",
];

// Central radial ring radii (world units centered at 0, 0)
export const RADIAL = {
  hubRadius: 102,
  chordRadius: 162,
  innerGuideRadius: 178,
  barInnerMin: 188,
  barOuter: 244,
  mainRing: 254,
  callLabelOrbit: 287,
  outerRing: 316,
  outerGuide: 332,
} as const;

// Full map world bounding box (includes Part 1 top arc + 6 flanking section cards + bottom ring)
export const WORLD_BOUNDS = {
  minX: -668,
  maxX: 668,
  minY: -512,
  maxY: 348,
  width: 1336,
  height: 860,
  centerX: 0,
  centerY: -82,
} as const;

export interface SectionLayout {
  part: number;
  shortTitle: string;
  title: string;
  subtitle: string;
  sidebarMeta: string;
  card?: CardRect;
  focusCenter: WorldPoint;
  focusZoomMultiplier: number;
  ringAnchorAngle?: number; // radians clockwise from 12 o'clock
}

export const SECTION_LAYOUTS: Record<number, SectionLayout> = {
  1: {
    part: 1,
    shortTitle: "Anatomy of a Cold Call",
    title: "Part 1 · Anatomy of a Cold Call",
    subtitle: "The 8-step structure every call follows",
    sidebarMeta: "8 steps",
    focusCenter: { x: 0, y: -395 },
    focusZoomMultiplier: 1.55,
    ringAnchorAngle: 0,
  },
  2: {
    part: 2,
    shortTitle: "Core Principles",
    title: "Part 2 · Core Principles",
    subtitle: "10 key habits from 33 real calls",
    sidebarMeta: "10 principles",
    card: { cx: -504, cy: -192, w: 304, h: 168 },
    focusCenter: { x: -450, y: -185 },
    focusZoomMultiplier: 1.75,
    ringAnchorAngle: -0.95,
  },
  3: {
    part: 3,
    shortTitle: "Objection & Rejection",
    title: "Part 3 · Objection & Rejection Playbook",
    subtitle: "8 response recipes + reference table",
    sidebarMeta: "8 recipes",
    card: { cx: -504, cy: 10, w: 304, h: 172 },
    focusCenter: { x: -440, y: 10 },
    focusZoomMultiplier: 1.75,
    ringAnchorAngle: -Math.PI / 2,
  },
  4: {
    part: 4,
    shortTitle: "Phrase Bank",
    title: "Part 4 · Phrase Bank",
    subtitle: "6 categories · 37 phrases",
    sidebarMeta: "6 categories · 37 phrases",
    card: { cx: 504, cy: 10, w: 304, h: 172 },
    focusCenter: { x: 440, y: 10 },
    focusZoomMultiplier: 1.75,
    ringAnchorAngle: Math.PI / 2,
  },
  5: {
    part: 5,
    shortTitle: "Do's and Don'ts",
    title: "Part 5 · Do's and Don'ts",
    subtitle: "12 practical pairs",
    sidebarMeta: "12 pairs",
    card: { cx: -504, cy: 212, w: 304, h: 168 },
    focusCenter: { x: -450, y: 205 },
    focusZoomMultiplier: 1.75,
    ringAnchorAngle: -2.2,
  },
  6: {
    part: 6,
    shortTitle: "Real Cold Calls",
    title: "Part 6 · 33 Real Cold Calls",
    subtitle: "33 Calls · 1,092 Lines",
    sidebarMeta: "33 calls · 1,092 lines",
    focusCenter: { x: 0, y: 0 },
    focusZoomMultiplier: 1.45,
  },
  7: {
    part: 7,
    shortTitle: "Rejection Drills",
    title: "Part 7 · Rejection Drills",
    subtitle: "8 practice scenarios (not real calls)",
    sidebarMeta: "8 practice scenarios",
    card: { cx: 504, cy: 212, w: 304, h: 176 },
    focusCenter: { x: 450, y: 205 },
    focusZoomMultiplier: 1.75,
    ringAnchorAngle: 2.2,
  },
  8: {
    part: 8,
    shortTitle: "One-Page Reference",
    title: "Part 8 · One-Page Reference",
    subtitle: "Quick reference cards linked to the 8 steps",
    sidebarMeta: "8 quick cards",
    card: { cx: 504, cy: -192, w: 304, h: 168 },
    focusCenter: { x: 450, y: -185 },
    focusZoomMultiplier: 1.75,
    ringAnchorAngle: 0.95,
  },
};

/** Round to 1/1000 world unit. Node and browsers can disagree in the last
 *  float digits of sin/cos; rounding keeps SSR markup identical to the client
 *  (no hydration mismatch) and is visually lossless. `+ 0` folds -0 into 0. */
const r3 = (n: number) => Math.round(n * 1000) / 1000 + 0;

export function polarToWorld(angleRad: number, radius: number): WorldPoint {
  return {
    x: r3(Math.sin(angleRad) * radius),
    y: r3(-Math.cos(angleRad) * radius),
  };
}

/**
 * Connection routing topology (deterministic, structured, no crisscross):
 *
 * 1. Hub→call: a straight RADIAL spoke. The quadratic control sits on the
 *    spoke itself, so the path degenerates to the spoke line — radials only
 *    ever meet at the centre (hidden under the hub disc). Any bow, however
 *    small, sweeps across neighbouring spokes' territory near the ring and
 *    reads as crisscross; the spoke merges cleanly with the call's own
 *    radial guide and bar fan.
 * 2. Recipe chords (call↔call): routed ALONG their circle (SVG arc at the
 *    chord radius), never through the centre — the old `Q 0 0` chords
 *    crossed every spoke near the hub and stacked into a fan at endpoints.
 * 3. Cross-part arcs (section card↔call): analytic shapes only (tangent
 *    line + circular arc + fillet, or one Bézier for near pairs), every
 *    line terminating at the call's single ring point — collinear with
 *    the hub spoke — never crossing card text or the bar band.
 */
export function hubArcControlPoint(angleRad: number, controlRadius: number): WorldPoint {
  return polarToWorld(angleRad, controlRadius);
}

/** Circular arc path along `radius` from one polar angle to another (short way). */
export function ringArcPath(fromAngle: number, toAngle: number, radius: number): string {
  const a = polarToWorld(fromAngle, radius);
  const b = polarToWorld(toAngle, radius);
  let delta = toAngle - fromAngle;
  while (delta > Math.PI) delta -= 2 * Math.PI;
  while (delta < -Math.PI) delta += 2 * Math.PI;
  const sweep = delta >= 0 ? 1 : 0;
  return `M ${a.x} ${a.y} A ${radius} ${radius} 0 0 ${sweep} ${b.x} ${b.y}`;
}

/** Control point pushed radially outward from a segment midpoint. */
export const CROSS_ARC_OUTWARD_PUSH = 44;
export function crossArcControlPoint(from: WorldPoint, to: WorldPoint): WorldPoint {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const len = Math.hypot(mx, my);
  if (len < 1e-6) return { x: mx, y: my - CROSS_ARC_OUTWARD_PUSH };
  const k = CROSS_ARC_OUTWARD_PUSH / len;
  return { x: mx + mx * k, y: my + my * k };
}

/** Orbit radius for cross-part arcs: outside the label orbit (287) and
 *  outer guide (332), inside every card's inner edge (364) — arcs following
 *  this ring can never cross card text or the bar band. */
export const CROSS_ARC_ORBIT_RADIUS = 340;

/** Smooth C1 path through points (midpoint-quadratic technique): no kinks at joins. */
export function smoothPathThrough(points: WorldPoint[]): string {
  if (points.length < 2) return "";
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const mid = {
      x: (points[i].x + points[i + 1].x) / 2,
      y: (points[i].y + points[i + 1].y) / 2,
    };
    d += ` Q ${points[i].x} ${points[i].y} ${mid.x} ${mid.y}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

/**
 * Cross-part path (card ↔ call). EVERY line for a call — hub spoke and all
 * cross-arcs — terminates at the SAME single point: the call's ring point.
 * Shapes are analytic (line / circular arc / one quadratic fillet), never
 * sampled polylines, so curves are perfect with no waviness:
 * - Near (|Δ| ≤ tangent offset + margin): one quadratic Bézier from the
 *   card to the junction point J = polar(toAngle, R) (control on the
 *   radial line, end tangent exactly radial), then ONE straight radial
 *   pipe J → ringPoint. Every cross-arc merges at J and enters the node
 *   through that single pipe, collinear with the hub spoke.
 * - Far: tangent line from the card onto the r=340 orbit (touch point at
 *   `fromAngle + sign·α`, α = acos(R/|from|), approach ⟂ radius there),
 *   a true circular arc along the periphery, a 28-unit quadratic fillet
 *   at the corner, then a straight radial segment into the ring point —
 *   again collinear with the hub spoke. Entry joins the periphery, exits
 *   hook into the exact node point; no cusps, no curls, no card crossings.
 */
export const CROSS_ARC_FILLET = 28;
export function crossArcPath(from: WorldPoint, toRing: WorldPoint, toAngle: number): string {
  const fromAngle = Math.atan2(from.x, -from.y);
  let delta = toAngle - fromAngle;
  while (delta > Math.PI) delta -= 2 * Math.PI;
  while (delta < -Math.PI) delta += 2 * Math.PI;
  const r0 = Math.hypot(from.x, from.y);
  const R = CROSS_ARC_ORBIT_RADIUS;
  if (r0 <= R) {
    const ctrl = polarToWorld(toAngle, R + 32);
    const junction = polarToWorld(toAngle, R);
    return `M ${from.x} ${from.y} Q ${ctrl.x} ${ctrl.y} ${junction.x} ${junction.y} L ${toRing.x} ${toRing.y}`;
  }
  const alpha = Math.acos(Math.min(1, R / r0));
  if (Math.abs(delta) <= alpha + 0.35) {
    const ctrl = polarToWorld(toAngle, R + 32);
    const junction = polarToWorld(toAngle, R);
    return `M ${from.x} ${from.y} Q ${ctrl.x} ${ctrl.y} ${junction.x} ${junction.y} L ${toRing.x} ${toRing.y}`;
  }
  const sign = Math.sign(delta);
  const entryAngle = fromAngle + sign * alpha;
  const endAngle = fromAngle + delta;
  const entry = polarToWorld(entryAngle, R);
  const filletAngle = CROSS_ARC_FILLET / R;
  const arcEnd = polarToWorld(endAngle - sign * filletAngle, R);
  const corner = polarToWorld(endAngle, R);
  const dive = polarToWorld(endAngle, R - CROSS_ARC_FILLET);
  const sweep = sign > 0 ? 1 : 0;
  return (
    `M ${from.x} ${from.y} L ${entry.x} ${entry.y} ` +
    `A ${R} ${R} 0 0 ${sweep} ${arcEnd.x} ${arcEnd.y} ` +
    `Q ${corner.x} ${corner.y} ${dive.x} ${dive.y} L ${toRing.x} ${toRing.y}`
  );
}

export interface CallGeometry {
  num: number;
  code: string;
  angle: number; // clockwise from 12 o'clock (0 rad)
  ringPoint: WorldPoint;
  labelPoint: WorldPoint;
  outerPoint: WorldPoint;
  segmentLines: number;
  barCount: number;
  barReach: number; // radial inward reach in world units
}

function buildCallGeometries(): CallGeometry[] {
  const calls = content.part6.calls;
  const maxLines = Math.max(...calls.map((c) => c.segmentLines));
  const minLines = Math.min(...calls.map((c) => c.segmentLines));

  return calls.map((c) => {
    // Uniform spacing guarantees zero label collisions; C33 sits just before 12:00, C01 just after, C11 at ~4:10.
    const angle = ((c.num - 0.3) / calls.length) * Math.PI * 2 + 0.14;
    const norm = (c.segmentLines - minLines) / Math.max(1, maxLines - minLines);
    const barCount = 3 + Math.round(norm * 4); // 3 to 7 fine radial bars per call
    const barReach = 18 + norm * (RADIAL.barOuter - RADIAL.barInnerMin - 18);

    return {
      num: c.num,
      code: `C${String(c.num).padStart(2, "0")}`,
      angle,
      ringPoint: polarToWorld(angle, RADIAL.mainRing),
      labelPoint: polarToWorld(angle, RADIAL.callLabelOrbit),
      outerPoint: polarToWorld(angle, RADIAL.outerRing),
      segmentLines: c.segmentLines,
      barCount,
      barReach,
    };
  });
}

export const CALL_GEOMETRIES: CallGeometry[] = buildCallGeometries();
export const CALL_GEO_BY_NUM = new Map<number, CallGeometry>(
  CALL_GEOMETRIES.map((g) => [g.num, g]),
);

// Part 1: 8-stage curved stepper arc positioned cleanly above the outer ring
export interface StageGeometry {
  n: number;
  shortLabel: string;
  x: number;
  y: number;
}

export const PART1_STAGES: StageGeometry[] = Array.from({ length: 8 }, (_, idx) => {
  const n = idx + 1;
  const t = idx / 7; // 0 .. 1
  const x = -280 + t * 560; // [-280, +280]
  // Gentle upward arc peaking at y = -410 at center and dipping to y = -378 at ends (clears outerGuide 332 by 46+ units)
  const normX = (t - 0.5) * 2; // [-1, +1]
  const y = -408 + normX * normX * 28;
  return {
    n,
    shortLabel: STAGE_SHORT_LABELS[idx] ?? `Step ${n}`,
    x,
    y,
  };
});

/**
 * Chamfered polygon path centered at (cx, cy) with width w, height h, and corner chamfer c.
 */
export function chamferPath(cx: number, cy: number, w: number, h: number, c = 14): string {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  return [
    `M ${x0 + c} ${y0}`,
    `L ${x1 - c} ${y0}`,
    `L ${x1} ${y0 + c}`,
    `L ${x1} ${y1 - c}`,
    `L ${x1 - c} ${y1}`,
    `L ${x0 + c} ${y1}`,
    `L ${x0} ${y1 - c}`,
    `L ${x0} ${y0 + c}`,
    "Z",
  ].join(" ");
}

/**
 * Compute Fit zoom & center for a given canvas viewport width & height.
 */
/** Portrait "home" framing factor over the literal bounding-box fit. The
 *  reference overview shows the complete map (all eight nodes inside the
 *  canvas), so the home view stays close to a literal fit — just 8% tighter,
 *  cropping a few px of node edge on each side so the ring and nodes read
 *  larger on a phone. The manual zoom minimum still allows zooming out to
 *  (and beyond) the literal full fit. Fit View returns to this home framing. */
export const PORTRAIT_HOME_ZOOM_FACTOR = 1.08;

export function computeFitCamera(
  viewportW: number,
  viewportH: number,
  mode: MapLayoutMode = "wide",
): { x: number; y: number; zoom: number } {
  const bounds = mode === "portrait" ? PORTRAIT_WORLD_BOUNDS : WORLD_BOUNDS;
  const padX = mode === "portrait" ? 20 : 36;
  const padY = mode === "portrait" ? 18 : 28;
  const availW = Math.max(200, viewportW - padX * 2);
  const availH = Math.max(200, viewportH - padY * 2);
  const literalFit = Math.min(availW / bounds.width, availH / bounds.height);
  const zoom = Math.max(
    0.22,
    Math.min(
      1.6,
      mode === "portrait" ? literalFit * PORTRAIT_HOME_ZOOM_FACTOR : literalFit,
    ),
  );
  return {
    x: bounds.centerX,
    y: bounds.centerY,
    zoom,
  };
}

// ---------------------------------------------------------------------------
// PORTRAIT (phone) composition
//
// The desktop composition is landscape: six 304-wide cards flank the ring at
// x = ±504. On a portrait phone that arrangement fits at a zoom where the
// cards shrink to unreadable slivers. The portrait composition keeps the
// SAME world units, the SAME central 33-call ring and the SAME camera, but
// rearranges the eight parts radially around the ring (each part keeps its
// desktop ring-anchor angle, so connection routing is unchanged) and renders
// each part as a compact, large-type node (see PortraitNodes) instead of
// shrinking the desktop card. Node footprints are deliberately large in
// world units (280×200) with large relative type, so at portrait home zoom
// (~0.33 on a phone) a node lands at ~92×66 screen px with a ~13px title —
// the same treatment as the reference mock, without touching desktop.
// ---------------------------------------------------------------------------

/** Compact portrait node footprint (world units). */
export const PORTRAIT_NODE_W = 280;
export const PORTRAIT_NODE_H = 200;
/** Radial distance of portrait node centres from the world origin. The inner
 *  edge of a side node sits at radius 455 − 140 = 315, just inside the outer
 *  guide ring (332) — the node visually attaches to the ring (as in the
 *  reference overview) while staying clear of the bar band and call labels. */
export const PORTRAIT_NODE_RADIUS = 455;
/** Vertical ellipse radius: portrait screens are tall, so the radial
 *  arrangement stretches vertically (ry > rx) the way the reference mock
 *  does — otherwise a width-fit leaves the top/bottom halves of the canvas
 *  empty. Angles remain each part's desktop ring-anchor angle. */
export const PORTRAIT_NODE_RADIUS_Y = 740;

/** Centre of each part's portrait node. Part 6 is the central hub (0, 0). */
export const PORTRAIT_NODE_CENTERS: Record<number, WorldPoint> = (() => {
  const centers: Record<number, WorldPoint> = { 6: { x: 0, y: 0 } };
  for (const p of [1, 2, 3, 4, 5, 7, 8]) {
    const angle = p === 1 ? 0 : SECTION_LAYOUTS[p].ringAnchorAngle ?? 0;
    centers[p] = {
      x: Math.sin(angle) * PORTRAIT_NODE_RADIUS,
      y: -Math.cos(angle) * PORTRAIT_NODE_RADIUS_Y,
    };
  }
  return centers;
})();

/** Portrait world bounding box (nodes + ring), used for Fit. Extremes:
 *  sides ±(455+140)=±595 (Parts 3/4), top −(740+100)=−840 (Part 1),
 *  bottom (740·0.589+100)=536 (Parts 5/7). */
export const PORTRAIT_WORLD_BOUNDS = {
  minX: -595,
  maxX: 595,
  minY: -840,
  maxY: 536,
  width: 1190,
  height: 1376,
  centerX: 0,
  centerY: -152,
} as const;

/** World point at a portrait node's inner edge — the attachment point every
 *  connection for that part starts from (same anchor in all zoom states,
 *  because nodes and paths share one camera transform). */
export function portraitNodeInnerAnchor(part: number): WorldPoint {
  const c = PORTRAIT_NODE_CENTERS[part];
  if (!c || part === 6) return { x: 0, y: 0 };
  const len = Math.hypot(c.x, c.y) || 1;
  const dx = -c.x / len;
  const dy = -c.y / len;
  const t = Math.min(
    Math.abs(dx) > 1e-6 ? PORTRAIT_NODE_W / 2 / Math.abs(dx) : Infinity,
    Math.abs(dy) > 1e-6 ? PORTRAIT_NODE_H / 2 / Math.abs(dy) : Infinity,
  );
  return { x: c.x + dx * t, y: c.y + dy * t };
}

/** Portrait focus centre for a part (legacy helper): the node centre shifted
 *  outward. Part 6 (the hub) focuses on the origin. The span-based
 *  `portraitPartFocusCamera` below is what the page actually flies to. */
export function portraitFocusCenter(part: number): WorldPoint {
  const c = PORTRAIT_NODE_CENTERS[part];
  if (!c || part === 6) return { x: 0, y: 0 };
  const len = Math.hypot(c.x, c.y) || 1;
  return { x: c.x + (c.x / len) * 130, y: c.y + (c.y / len) * 130 };
}

// ---------------------------------------------------------------------------
// Portrait focused-region clusters
//
// Selecting a part never rebuilds the map: the node stays at its world
// position and the camera flies. Its associated content appears as a compact
// cluster immediately outward of the node — a single close pill column for
// most parts (the Phrase Bank reference state, panel 2), two columns only
// for Part 5's twelve pairs and Part 8's eight reference cards. Short
// connectors join the node edge to the nearest pills; no long branching
// curves to distant pills. Part 1 is the exception: its eight steps are a
// horizontal sequence (below), never a fan.
// ---------------------------------------------------------------------------

export const PORTRAIT_CLUSTER_PILL_H = 62;
export const PORTRAIT_CLUSTER_GAP_X = 14;
export const PORTRAIT_CLUSTER_GAP_Y = 12;
const PORTRAIT_CLUSTER_PAD = 18;
const PORTRAIT_CLUSTER_GAP = 36;

/** Number of associated child nodes a part reveals in its focused region. */
export function portraitChildCount(part: number): number {
  switch (part) {
    case 2:
      return content.part2.principles.length;
    case 3:
      return content.part3.recipes.length + 1; // + reference table
    case 4:
      return content.part4.categories.length;
    case 5:
      return content.part5.pairs.length;
    case 7:
      return content.part7.drills.length;
    case 8:
      return content.part8.steps.length;
    default:
      return 0;
  }
}

export interface PortraitClusterLayout {
  cols: number;
  rows: number;
  pillW: number;
  pillH: number;
  gridW: number;
  gridH: number;
  containerW: number;
  containerH: number;
  containerCenter: WorldPoint;
  /** 1 when the cluster sits to the right of the node, -1 to the left. */
  side: 1 | -1;
  /** Bounding box of node + container (what the focus camera must frame). */
  spanCenter: WorldPoint;
  spanW: number;
  spanH: number;
}

export function portraitClusterLayout(part: number): PortraitClusterLayout | null {
  const count = portraitChildCount(part);
  const node = PORTRAIT_NODE_CENTERS[part];
  if (count === 0 || !node) return null;
  // Reference focused state (panel 2) is a single close column of pills
  // beside the node. Only the two largest sets (Part 5's 12 pairs, Part 8's
  // 8 reference cards) go two-column so the column stays frameable.
  const cols = part === 5 || part === 8 ? 2 : 1;
  const rows = Math.ceil(count / cols);
  const pillW = cols === 1 ? 210 : 178;
  const pillH = PORTRAIT_CLUSTER_PILL_H;
  const gridW = cols * pillW + (cols - 1) * PORTRAIT_CLUSTER_GAP_X;
  const gridH = rows * pillH + (rows - 1) * PORTRAIT_CLUSTER_GAP_Y;
  const containerW = gridW + PORTRAIT_CLUSTER_PAD * 2;
  const containerH = gridH + PORTRAIT_CLUSTER_PAD * 2;
  const side: 1 | -1 = node.x >= 0 ? 1 : -1;
  const containerCenter: WorldPoint = {
    x: node.x + side * (PORTRAIT_NODE_W / 2 + PORTRAIT_CLUSTER_GAP + containerW / 2),
    y: node.y,
  };
  const minX = Math.min(node.x - PORTRAIT_NODE_W / 2, containerCenter.x - containerW / 2);
  const maxX = Math.max(node.x + PORTRAIT_NODE_W / 2, containerCenter.x + containerW / 2);
  const minY = Math.min(node.y - PORTRAIT_NODE_H / 2, containerCenter.y - containerH / 2);
  const maxY = Math.max(node.y + PORTRAIT_NODE_H / 2, containerCenter.y + containerH / 2);
  return {
    cols,
    rows,
    pillW,
    pillH,
    gridW,
    gridH,
    containerW,
    containerH,
    containerCenter,
    side,
    spanCenter: { x: (minX + maxX) / 2, y: (minY + maxY) / 2 },
    spanW: maxX - minX,
    spanH: maxY - minY,
  };
}

/** Part 1's sequential step track on portrait: a straight horizontal row of
 *  numbered circles between the Part 1 node and the hub ring, connected by
 *  one continuous line — the desktop sequence, kept sequential. */
export const PORTRAIT_SEQ_SPACING = 62;
export const PORTRAIT_SEQ_RADIUS = 26;
export function portraitPart1SequenceY(): number {
  return PORTRAIT_NODE_CENTERS[1].y + PORTRAIT_NODE_H / 2 + 92;
}

export interface PortraitFocusSpan {
  center: WorldPoint;
  width: number;
  height: number;
}

/** World span the portrait focus camera must frame for a part: node plus its
 *  cluster (or, for Part 1, node plus the step sequence; for Part 6, the hub
 *  ring). The node itself never moves — only the camera does. */
export function portraitFocusSpan(part: number): PortraitFocusSpan {
  if (part === 6) return { center: { x: 0, y: 0 }, width: 700, height: 700 };
  const node = PORTRAIT_NODE_CENTERS[part];
  if (part === 1) {
    const top = node.y - PORTRAIT_NODE_H / 2;
    const bottom = portraitPart1SequenceY() + 96;
    return {
      center: { x: node.x, y: (top + bottom) / 2 },
      width: PORTRAIT_SEQ_SPACING * 7 + 120,
      height: bottom - top,
    };
  }
  const cluster = portraitClusterLayout(part);
  if (cluster) {
    return { center: cluster.spanCenter, width: cluster.spanW, height: cluster.spanH };
  }
  return { center: node, width: PORTRAIT_NODE_W, height: PORTRAIT_NODE_H };
}

/** Portrait focus ("fly to") camera for a part: fits the part's focus span
 *  (node + associated cluster) inside the canvas with a small margin,
 *  clamped to a sensible zoom band relative to the portrait home fit. */
export function portraitPartFocusCamera(
  part: number,
  viewportW: number,
  viewportH: number,
  fitZoom: number,
): { x: number; y: number; zoom: number } {
  const span = portraitFocusSpan(part);
  const availW = Math.max(200, viewportW - 32);
  const availH = Math.max(200, viewportH - 32);
  const fitZoomForSpan = Math.min(availW / span.width, availH / span.height);
  const clamped = Math.max(fitZoom * 1.25, Math.min(fitZoom * 2.4, fitZoomForSpan));
  // Width-driven spans underfill the tall canvas, which would strand the
  // region mid-screen under a dead band below the header. Bias the framing
  // upward (larger camera y = content renders higher) so focused regions
  // anchor near the top like the reference, with the surplus space falling
  // below the span. The hub (Part 6) stays centered.
  const visibleH = viewportH / clamped;
  const topMargin = (visibleH - span.height) / 2;
  const yBias =
    part === 6 ? 0 : Math.min(visibleH * 0.1, Math.max(0, topMargin - 40));
  return { x: span.center.x, y: span.center.y + yBias, zoom: clamped };
}
