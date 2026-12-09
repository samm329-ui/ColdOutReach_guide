// Automated tests for camera transforms + connection geometry (§10).
// Run: node scripts/test-camera.mjs   (or: npm test)
// camera.ts is pure/typed and imported directly under Node's type stripping.
// Connection endpoints mirror geometry.ts polarToWorld (line 153-158) and the
// uniform call-angle formula (line 179) with RADIAL radii (line 29-39) —
// geometry.ts itself imports content.json via an extensionless path that
// Node ESM cannot resolve, so the formula is replicated verbatim here.
import {
  cameraNear,
  clampNum,
  focusZoom,
  interpolateCamera,
  panBy,
  wheelFactor,
  zoomAtPoint,
  zoomRange,
} from "../src/lib/camera.ts";

let passed = 0;
let failed = 0;
function check(name, cond, detail = "") {
  if (cond) {
    passed++;
    console.log(`  PASS ${name}`);
  } else {
    failed++;
    console.log(`  FAIL ${name} ${detail}`);
  }
}
const approx = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

// --- world<->screen helpers (same model as KnowledgeCanvas worldTransform)
const toWorld = (cam, sx, sy, size) => ({
  x: cam.x + (sx - size.w / 2) / cam.zoom,
  y: cam.y + (sy - size.h / 2) / cam.zoom,
});
const toScreen = (cam, wx, wy, size) => ({
  x: size.w / 2 + (wx - cam.x) * cam.zoom,
  y: size.h / 2 + (wy - cam.y) * cam.zoom,
});

console.log("== zoomAtPoint: anchor world-point is preserved ==");
{
  const size = { w: 1184, h: 780 };
  const cam = { x: 120, y: -60, zoom: 0.77 };
  const anchor = { x: 900, y: 180 };
  const before = toWorld(cam, anchor.x, anchor.y, size);
  for (const factor of [1.1, 0.91, 2.5, 0.4]) {
    const next = zoomAtPoint(cam, anchor, size, factor, zoomRange(0.77));
    const afterScreen = toScreen(next, before.x, before.y, size);
    check(
      `factor ${factor}: anchor stays fixed`,
      approx(afterScreen.x, anchor.x, 1e-6) && approx(afterScreen.y, anchor.y, 1e-6),
      `got ${JSON.stringify(afterScreen)}`,
    );
  }
  // Centre anchor == button zoom semantics (x/y preserved)
  const centred = zoomAtPoint(cam, { x: size.w / 2, y: size.h / 2 }, size, 1.25, zoomRange(0.77));
  check("centre anchor keeps x/y", centred.x === cam.x && centred.y === cam.y);
}

console.log("== wheelFactor: total-zoom depends on total delta, not event rate ==");
{
  const many = Math.pow(wheelFactor(-1, 0), 100); // 100 precision ticks
  const one = wheelFactor(-100, 0); // one notch
  check("100x(-1) == 1x(-100)", approx(many, one, 1e-9), `${many} vs ${one}`);
  const lines = wheelFactor(-6, 1); // ~6 lines ≈ 96px
  check("line mode ≈ pixel mode", approx(lines, wheelFactor(-96, 0), 1e-9));
  check("zoom-in > 1, zoom-out < 1", wheelFactor(-50, 0) > 1 && wheelFactor(50, 0) < 1);
  check("ctrl pinch small delta still zooms in", wheelFactor(-2, 0) > 1);
}

console.log("== limits: single zoomRange for wheel/pinch/buttons/focus ==");
{
  const r = zoomRange(0.77);
  check("range brackets fit", r.min < 0.77 && 0.77 < r.max, JSON.stringify(r));
  check("focus zoom respects max at large fit", focusZoom(1.6, 1.75) <= zoomRange(1.6).max);
  check("focus zoom = fit*multiplier when in range", approx(focusZoom(0.77, 1.75), 0.77 * 1.75));
  const clamped = zoomAtPoint({ x: 0, y: 0, zoom: 0.77 }, { x: 10, y: 10 }, { w: 100, h: 100 }, 100, r);
  check("zoom clamps at max", approx(clamped.zoom, r.max));
}

console.log("== interpolateCamera: geometric zoom, exact endpoints ==");
{
  const a = { x: -400, y: 100, zoom: 0.5 };
  const b = { x: 300, y: -200, zoom: 2.0 };
  const mid = interpolateCamera(a, b, 0.5);
  check("midpoint zoom = geometric mean", approx(mid.zoom, Math.sqrt(0.5 * 2.0)), String(mid.zoom));
  check("midpoint x/y = linear mean", approx(mid.x, -50) && approx(mid.y, -50));
  const e0 = interpolateCamera(a, b, 0);
  const e1 = interpolateCamera(a, b, 1);
  check("endpoints exact", approx(e0.zoom, a.zoom) && approx(e1.zoom, b.zoom) && approx(e1.x, b.x));
}

console.log("== panBy: content follows pointer, bounds clamp ==");
{
  const cam = { x: 0, y: 0, zoom: 2 };
  const next = panBy(cam, 100, -50, { minX: -900, maxX: 900, minY: -650, maxY: 550 });
  check("pan math", approx(next.x, -50) && approx(next.y, 25), JSON.stringify(next));
  const clamped = panBy(cam, 10000, 0, { minX: -900, maxX: 900, minY: -650, maxY: 550 });
  check("pan clamps", clamped.x === -900);
}

console.log("== cameraNear: skip redundant flights ==");
{
  check("near identical", cameraNear({ x: 0, y: 0, zoom: 1 }, { x: 10, y: -10, zoom: 1.01 }));
  check("far not near", !cameraNear({ x: 0, y: 0, zoom: 1 }, { x: 300, y: 0, zoom: 1 }));
}

console.log("== mobile zoom-out: monotonic decrease (regression: forced zoom=1) ==");
{
  const mobileOut = (c) => {
    const z = clampNum(c.zoom * 0.82, 0.85, 2.6);
    return z <= 1.02 ? { x: 0, y: 0, zoom: z } : { ...c, zoom: z };
  };
  check("0.90 -> 0.85 (never increases)", approx(mobileOut({ x: 40, y: 30, zoom: 0.9 }).zoom, 0.85));
  check("1.10 -> 0.902", approx(mobileOut({ x: 40, y: 30, zoom: 1.1 }).zoom, 0.902, 1e-9));
  check("recenter only", mobileOut({ x: 40, y: 30, zoom: 1.1 }).x === 0);
}

console.log("== connection geometry: every call endpoint lies on its ring ==");
{
  // Verbatim geometry.ts:153-158 polar + :179 angle + RADIAL.mainRing=254.
  const polar = (angle, r) => ({ x: Math.sin(angle) * r, y: -Math.cos(angle) * r });
  const MAIN_RING = 254;
  const HUB = { x: 0, y: 0 }; // hub centre = world origin (KC hub circle cx=0 cy=0)
  let allOnRing = true;
  let allDistinct = true;
  const seen = new Set();
  for (let num = 1; num <= 33; num++) {
    const angle = ((num - 0.3) / 33) * Math.PI * 2 + 0.14;
    const p = polar(angle, MAIN_RING);
    const distFromHub = Math.hypot(p.x - HUB.x, p.y - HUB.y);
    if (!approx(distFromHub, MAIN_RING, 1e-9)) allOnRing = false;
    const key = `${Math.round(p.x * 10)},${Math.round(p.y * 10)}`;
    if (seen.has(key)) allDistinct = false;
    seen.add(key);
  }
  check("all 33 hub->call endpoints at exact ring radius", allOnRing);
  check("all 33 endpoints distinct (no two calls share a point)", allDistinct);
  // Section anchors: distinct angles per part (geometry.ts SECTION_LAYOUTS)
  const anchors = [-0.95, -Math.PI / 2, Math.PI / 2, -2.2, 2.2, 0.95];
  const anchorPts = anchors.map((a) => polar(a, 316)); // RADIAL.outerRing
  const uniq = new Set(anchorPts.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`));
  check("6 section anchors distinct on outer ring", uniq.size === 6);
}

console.log("== connection routing: straight spokes, ring chords, outside cross-arcs ==");
{
  // Mirror of geometry.ts: hubArcControlPoint (on-spoke), ringArcPath,
  // crossArcControlPoint, crossArcPath.
  const polar = (angle, r) => ({ x: Math.sin(angle) * r, y: -Math.cos(angle) * r });
  const hubCtrl = (angle, r) => polar(angle, r);
  const normDelta = (d) => {
    let x = d;
    while (x > Math.PI) x -= 2 * Math.PI;
    while (x < -Math.PI) x += 2 * Math.PI;
    return x;
  };
  // Mirror of geometry.ts crossArcPath (analytic v5): near = single Bézier
  // with control on the radial line; far = tangent line + circular arc +
  // quadratic fillet + radial segment. All end at the ring point (254).
  const crossParts = (from, toRing, toAngle) => {
    const fromAngle = Math.atan2(from.x, -from.y);
    const delta = normDelta(toAngle - fromAngle);
    const r0 = Math.hypot(from.x, from.y);
    const R = 340;
    if (r0 <= R || Math.abs(delta) <= Math.acos(Math.min(1, R / r0)) + 0.35) {
      return { kind: "near", ctrl: polar(toAngle, R + 32), junction: polar(toAngle, R), end: toRing };
    }
    const alpha = Math.acos(Math.min(1, R / r0));
    const sign = Math.sign(delta);
    const entryAngle = fromAngle + sign * alpha;
    const endAngle = fromAngle + delta;
    return {
      kind: "far",
      entry: polar(entryAngle, R),
      arcEnd: polar(endAngle - sign * (28 / R), R),
      corner: polar(endAngle, R),
      dive: polar(endAngle, R - 28),
      end: toRing,
    };
  };
  const sinBetween = (u, v) =>
    Math.abs(u.x * v.y - u.y * v.x) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y));


  // 1) Hub spoke is exactly radial for all 33 calls (collinear control):
  //    tangent deviation from the spoke direction is 0 — spokes can never
  //    crisscross each other or neighbouring bars.
  let maxDev = 0;
  for (let num = 1; num <= 33; num++) {
    const angle = ((num - 0.3) / 33) * Math.PI * 2 + 0.14;
    const ring = polar(angle, 254);
    const ctrl = hubCtrl(angle, 125);
    const tan = { x: ring.x - ctrl.x, y: ring.y - ctrl.y };
    // Collinearity via cross product (acos loses precision near 0).
    const cross = Math.abs(tan.x * ring.y - tan.y * ring.x) / (Math.hypot(tan.x, tan.y) * Math.hypot(ring.x, ring.y));
    maxDev = Math.max(maxDev, cross);
  }
  check("hub spokes exactly radial for all 33 calls", maxDev < 1e-9, `max sin(deviation) ${maxDev}`);

  // 2) Ring chords stay on their circle: midpoint of the minor arc is at
  //    the chord radius (never dives toward the centre like Q 0 0 did).
  const chordMidRadius = (a1, a2, r) => {
    const midA = a1 + normDelta(a2 - a1) / 2;
    return Math.hypot(...Object.values(polar(midA, r)));
  };
  check(
    "chord arc midpoints stay on chord radius",
    approx(chordMidRadius(0.5, 2.4, 162), 162, 1e-9) && approx(chordMidRadius(5.9, 0.4, 162), 162, 1e-9),
  );
  check(
    "chord sweep takes the short way across 0/2pi wrap",
    normDelta(0.4 - 5.9) > 0 && normDelta(0.4 - 5.9) < Math.PI,
  );

  // 3) Single-point entry (user requirement): EVERY cross-arc for a call —
  //    near or far, from any card — terminates at the identical ring point
  //    (r=254 on the call's spoke), the same point the hub spoke ends at.
  const ringPt = (num) => polar(((num - 0.3) / 33) * Math.PI * 2 + 0.14, 254);
  const angleOf = (num) => ((num - 0.3) / 33) * Math.PI * 2 + 0.14;
  const cards = {
    part2: { x: -364, y: -192 },
    part3: { x: -364, y: 10 },
    part4: { x: 364, y: 10 },
  };
  for (const num of [8, 12, 30]) {
    const ends = Object.values(cards).map((c) => crossParts(c, ringPt(num), angleOf(num)).end);
    const same = ends.every((e) => approx(e.x, ends[0].x, 1e-12) && approx(e.y, ends[0].y, 1e-12));
    check(`C${num}: all cross-arcs end at the single ring point`, same);
  }
  // 4) Near regime: end tangent collinear with the spoke (control on radial
  //    line) — arc meets hub spoke at the point as one straight radial.
  const near8 = crossParts(cards.part4, ringPt(8), angleOf(8));
  check("near regime selected for Part4->C08", near8.kind === "near");
  const nearTan = { x: near8.junction.x - near8.ctrl.x, y: near8.junction.y - near8.ctrl.y };
  check("near merges at junction, then single radial pipe",
    sinBetween(nearTan, ringPt(8)) < 1e-9 &&
    approx(Math.hypot(near8.junction.x, near8.junction.y), 340, 1e-9));
  // 5) Far regime: tangent entry perpendicular to orbit radius; fillet
  //    corner on orbit; dive segment radial (collinear with spoke).
  const far12 = crossParts(cards.part3, ringPt(12), angleOf(12)); // Part3 -> C12
  check("far regime selected for Part3->C12", far12.kind === "far");
  const approach = { x: far12.entry.x - cards.part3.x, y: far12.entry.y - cards.part3.y };
  const dotPerp = Math.abs((approach.x * far12.entry.x + approach.y * far12.entry.y) /
    (Math.hypot(approach.x, approach.y) * Math.hypot(far12.entry.x, far12.entry.y)));
  check("far entry tangent to orbit (perpendicular)", dotPerp < 1e-9, `cos(angle)=${dotPerp}`);
  check("far entry/corner/arcEnd on orbit r=340",
    [far12.entry, far12.corner, far12.arcEnd].every((p) => approx(Math.hypot(p.x, p.y), 340, 1e-9)));
  const diveVec = { x: ringPt(12).x - far12.dive.x, y: ringPt(12).y - far12.dive.y };
  check("far dive segment collinear with spoke", sinBetween(diveVec, ringPt(12)) < 1e-9);
  const p30 = crossParts(cards.part2, ringPt(30), angleOf(30)); // Part2 -> C30 (user's screenshot)
  const tan30 = p30.kind === "near"
    ? { x: p30.junction.x - p30.ctrl.x, y: p30.junction.y - p30.ctrl.y }
    : { x: ringPt(30).x - p30.dive.x, y: ringPt(30).y - p30.dive.y };
  check("Part2->C30 enters ring point collinear with spoke", sinBetween(tan30, ringPt(30)) < 1e-9);
}

console.log("== glide damping + smootherstep easing ==");
{
  const { dampFactor } = await import("../src/lib/camera.ts");
  const { easeInOutSmoother } = await import("../src/lib/motion.ts");
  check("dampFactor(16ms) in (0,1)", dampFactor(16) > 0 && dampFactor(16) < 1);
  check("dampFactor monotonic in dt", dampFactor(8) < dampFactor(16) && dampFactor(16) < dampFactor(64));
  // Simulated glide converges onto the target and stays there.
  let cur = { x: -500, y: 300, zoom: 0.6 };
  const target = { x: 253, y: 9, zoom: 1.4 };
  for (let i = 0; i < 240; i++) {
    cur = interpolateCamera(cur, target, dampFactor(16));
  }
  check("glide converges to target", cameraNear(cur, target, 2), JSON.stringify(cur));
  check("smootherstep endpoints", easeInOutSmoother(0) === 0 && easeInOutSmoother(1) === 1);
  check("smootherstep midpoint", approx(easeInOutSmoother(0.5), 0.5, 1e-12));
  let mono = true;
  let prev = -1;
  for (let i = 0; i <= 20; i++) {
    const v = easeInOutSmoother(i / 20);
    if (v < prev) mono = false;
    prev = v;
  }
  check("smootherstep monotonic", mono);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
