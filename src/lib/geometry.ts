import { content } from "./model";

export type ViewMode = "fit" | "region" | "connections" | "drills";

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
    subtitle: "33 Calls · 1,208 Lines",
    sidebarMeta: "33 calls · 1,208 lines",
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

export function polarToWorld(angleRad: number, radius: number): WorldPoint {
  return {
    x: Math.sin(angleRad) * radius,
    y: -Math.cos(angleRad) * radius,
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
export function computeFitCamera(
  viewportW: number,
  viewportH: number,
): { x: number; y: number; zoom: number } {
  const padX = 36;
  const padY = 28;
  const availW = Math.max(200, viewportW - padX * 2);
  const availH = Math.max(200, viewportH - padY * 2);
  const zoom = Math.max(
    0.25,
    Math.min(1.6, Math.min(availW / WORLD_BOUNDS.width, availH / WORLD_BOUNDS.height)),
  );
  return {
    x: WORLD_BOUNDS.centerX,
    y: WORLD_BOUNDS.centerY,
    zoom,
  };
}
