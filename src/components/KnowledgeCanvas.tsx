"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { content } from "@/lib/model";
import {
  CALL_GEOMETRIES,
  CALL_GEO_BY_NUM,
  crossArcControlPoint,
  crossArcPath,
  hubArcControlPoint,
  polarToWorld,
  portraitNodeInnerAnchor,
  ringArcPath,
  RADIAL,
  SECTION_LAYOUTS,
  type MapLayoutMode,
  type ViewMode,
  type WorldPoint,
} from "@/lib/geometry";
import { GRAPH } from "@/lib/relationships";
import {
  angleOfPoint,
  normAngleDelta,
  panBy,
  wheelFactor,
  zoomAtPoint,
  zoomRange,
  type CameraState,
  type WheelZoomIntent,
} from "@/lib/camera";
import { easeInOutSmoother } from "@/lib/motion";
import SectionMotifs from "./SectionMotifs";

export type { CameraState };

interface KnowledgeCanvasProps {
  activePart: number | null;
  selectedId: string | null;
  viewMode: ViewMode;
  camera: CameraState;
  fitZoom: number;
  reducedMotion: boolean;
  onCameraChange: (next: CameraState) => void;
  onWheelZoom: (intent: WheelZoomIntent) => void;
  onViewportResize: (w: number, h: number) => void;
  onSelectNode: (id: string) => void;
  onResetFit: () => void;
  /** Portrait phones rearrange the part nodes radially (same world, same
   *  camera); desktop/tablet keep the wide composition. Default "wide". */
  layoutMode?: MapLayoutMode;
}

const WAVEFORM_HEIGHTS = [6, 11, 16, 9, 20, 13, 22, 14, 18, 10, 7];

const PAN_BOUNDS = { minX: -900, maxX: 900, minY: -650, maxY: 550 };

export default function KnowledgeCanvas({
  activePart,
  selectedId,
  viewMode,
  camera,
  fitZoom,
  reducedMotion,
  onCameraChange,
  onWheelZoom,
  onViewportResize,
  onSelectNode,
  onResetFit,
  layoutMode = "wide",
}: KnowledgeCanvasProps) {
  const isPortrait = layoutMode === "portrait";
  // Attachment point for a part's connection arcs: the desktop card edge
  // (unchanged values on wide) or the portrait node's inner edge. Nodes and
  // paths share this one anchor per part in every camera state.
  const partAnchor = React.useCallback(
    (part: number): WorldPoint | null => {
      if (isPortrait) return part === 6 ? null : portraitNodeInnerAnchor(part);
      const card = SECTION_LAYOUTS[part]?.card;
      if (!card) return null;
      if (part === 8) return { x: card.cx - card.w / 2, y: card.cy - 20 };
      return card.cx > 0
        ? { x: card.cx - card.w / 2, y: card.cy }
        : { x: card.cx + card.w / 2, y: card.cy };
    },
    [isPortrait],
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1100, h: 760 });
  const [hoverId, setHoverId] = useState<string | null>(null);

  const camRef = useRef(camera);
  useEffect(() => {
    camRef.current = camera;
  }, [camera]);

  // Interactive wheel rotation: dragging on the wheel spins the call ring
  // around the hub (with inertia); Fit View eases it back to 0.
  const [wheelRot, setWheelRotState] = useState(0);
  const wheelRotRef = useRef(0);
  const wheelRafRef = useRef<number | null>(null);
  const setWheelRot = React.useCallback((v: number) => {
    wheelRotRef.current = v;
    setWheelRotState(v);
  }, []);
  const cancelWheelAnim = React.useCallback(() => {
    if (wheelRafRef.current !== null) {
      cancelAnimationFrame(wheelRafRef.current);
      wheelRafRef.current = null;
    }
  }, []);

  // Fit View resets rotation (shortest-wrap tween to 0; instant if reduced).
  useEffect(() => {
    if (viewMode !== "fit") return;
    cancelWheelAnim();
    const cur = wheelRotRef.current;
    const norm = Math.atan2(Math.sin(cur), Math.cos(cur));
    if (Math.abs(norm) < 1e-4) {
      if (cur !== 0) setWheelRot(0);
      return;
    }
    if (reducedMotion) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWheelRot(0);
      return;
    }
    const start = performance.now();
    const dur = 550;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      setWheelRot(norm * (1 - easeInOutSmoother(t)));
      if (t < 1) {
        wheelRafRef.current = requestAnimationFrame(tick);
      } else {
        wheelRafRef.current = null;
        setWheelRot(0);
      }
    };
    wheelRafRef.current = requestAnimationFrame(tick);
  }, [viewMode, reducedMotion, cancelWheelAnim, setWheelRot]);

  useEffect(() => () => cancelWheelAnim(), [cancelWheelAnim]);

  // Emit a camera change and mirror it into camRef synchronously, so a
  // burst of wheel/pinch events never computes from a stale pose.
  const emitCamera = React.useCallback(
    (next: CameraState) => {
      camRef.current = next;
      onCameraChange(next);
    },
    [onCameraChange],
  );

  // Set on pointer-up after a real drag; consumed by the capture-phase
  // click guard so a pan release never activates the node underneath.
  const suppressClickRef = useRef(false);

  // Drag & pinch state
  const pointerState = useRef<{
    pointers: Map<number, { x: number; y: number }>;
    downX: number;
    downY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
    pinchDist: number;
    pinchMid: { x: number; y: number };
    mode: "pan" | "rotate";
    wheelLastAngle: number;
    wheelVel: number;
    wheelLastT: number;
    wheelTotal: number;
  }>({
    pointers: new Map(),
    downX: 0,
    downY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
    pinchDist: 0,
    pinchMid: { x: 0, y: 0 },
    mode: "pan",
    wheelLastAngle: 0,
    wheelVel: 0,
    wheelLastT: 0,
    wheelTotal: 0,
  });

  // Screen point → world point (hub-centred grab classification for rotate).
  const toWorldPoint = React.useCallback((clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const cam = camRef.current;
    return {
      x: cam.x + (clientX - rect.left - rect.width / 2) / cam.zoom,
      y: cam.y + (clientY - rect.top - rect.height / 2) / cam.zoom,
    };
  }, []);

  // Measure container dynamically (recalculates cleanly when sidebar or right panel opens/closes)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width === 0 || rect.height === 0) return;
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      setSize({ w, h });
      onViewportResize(w, h);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [onViewportResize]);

  // Wheel zoom around cursor. Magnitude-proportional factor (lib/camera):
  // total zoom depends on total scroll distance, not event rate, and
  // trackpad ctrl+wheel pinch follows the same curve. The page owns the
  // accumulation target and glides to it (no per-event steps).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      onWheelZoom({
        anchor: { x: e.clientX - rect.left, y: e.clientY - rect.top },
        size: { w: rect.width, h: rect.height },
        factor: wheelFactor(e.deltaY, e.deltaMode),
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [onWheelZoom]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const ps = pointerState.current;
    suppressClickRef.current = false;
    setHoverId(null);
    cancelWheelAnim();
    ps.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ps.pointers.size === 1) {
      ps.downX = e.clientX;
      ps.downY = e.clientY;
      ps.lastX = e.clientX;
      ps.lastY = e.clientY;
      ps.moved = false;
      // Grabbing the wheel (near the hub ring) spins it; grabbing open
      // canvas pans. Hub-centre dead zone keeps plain hub clicks clean.
      // Touch pointers always pan (mobile gesture spec: one-finger drag =
      // pan) — wheel-spin stays a mouse/pen desktop interaction.
      const w = toWorldPoint(e.clientX, e.clientY);
      const r = w ? Math.hypot(w.x, w.y) : 0;
      if (e.pointerType !== "touch" && w && r > 40 && r <= 340) {
        ps.mode = "rotate";
        ps.wheelLastAngle = angleOfPoint(w.x, w.y);
        ps.wheelVel = 0;
        ps.wheelTotal = 0;
        ps.wheelLastT = performance.now();
      } else {
        ps.mode = "pan";
      }
    } else if (ps.pointers.size === 2) {
      const pts = [...ps.pointers.values()];
      ps.pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      ps.pinchMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ps = pointerState.current;
    if (!ps.pointers.has(e.pointerId)) return;
    ps.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (ps.pointers.size > 2) return;

    const rect = containerRef.current?.getBoundingClientRect();
    if (ps.pointers.size === 2 && rect) {
      const pts = [...ps.pointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      if (ps.pinchDist > 0) {
        // Zoom about the moving midpoint AND pan by its translation, so a
        // two-finger drag carries the world with the fingers.
        const zoomed = zoomAtPoint(
          camRef.current,
          { x: mid.x - rect.left, y: mid.y - rect.top },
          { w: rect.width, h: rect.height },
          dist / ps.pinchDist,
          zoomRange(fitZoom),
        );
        emitCamera(panBy(zoomed, mid.x - ps.pinchMid.x, mid.y - ps.pinchMid.y));
        ps.pinchDist = dist;
        ps.moved = true;
      }
      ps.pinchMid = mid;
      return;
    }

    if (ps.mode === "rotate" && ps.pointers.size === 1) {
      const w = toWorldPoint(e.clientX, e.clientY);
      if (w) {
        const curAngle = angleOfPoint(w.x, w.y);
        const dTheta = normAngleDelta(ps.wheelLastAngle, curAngle);
        const now = performance.now();
        const dt = now - ps.wheelLastT;
        if (dTheta !== 0) {
          setWheelRot(wheelRotRef.current + dTheta);
          ps.wheelTotal += Math.abs(dTheta);
          if (dt > 0) {
            ps.wheelVel = 0.65 * ps.wheelVel + 0.35 * (dTheta / dt);
          }
          if (!ps.moved && ps.wheelTotal > 0.02) {
            ps.moved = true;
            try {
              containerRef.current?.setPointerCapture(e.pointerId);
            } catch {
              /* ignore */
            }
          }
        }
        ps.wheelLastAngle = curAngle;
        ps.wheelLastT = now;
        ps.lastX = e.clientX;
        ps.lastY = e.clientY;
        return;
      }
    }

    const dx = e.clientX - ps.lastX;
    const dy = e.clientY - ps.lastY;
    if (!ps.moved && Math.hypot(e.clientX - ps.downX, e.clientY - ps.downY) > 5) {
      ps.moved = true;
      setHoverId(null);
      // Capture only once the drag threshold is crossed so plain node
      // clicks are unaffected; capture also retargets the eventual click
      // to the container, reinforcing drag-click suppression.
      try {
        containerRef.current?.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    if (ps.moved) {
      emitCamera(panBy(camRef.current, dx, dy, PAN_BOUNDS));
    }
    ps.lastX = e.clientX;
    ps.lastY = e.clientY;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const ps = pointerState.current;
    ps.pointers.delete(e.pointerId);
    if (ps.pointers.size === 0) {
      // `moved` must outlive pointer-up: the click event fires after it.
      suppressClickRef.current = ps.moved;
      ps.moved = false;
      // Flick inertia for wheel rotation (exponential decay, ~220ms tau).
      if (ps.mode === "rotate" && !reducedMotion && Math.abs(ps.wheelVel) > 0.00035) {
        let vel = ps.wheelVel;
        let last = performance.now();
        const spin = (now: number) => {
          const dt = Math.min(64, now - last);
          last = now;
          setWheelRot(wheelRotRef.current + vel * dt);
          vel *= Math.exp(-dt / 220);
          if (Math.abs(vel) > 0.00004) {
            wheelRafRef.current = requestAnimationFrame(spin);
          } else {
            wheelRafRef.current = null;
          }
        };
        wheelRafRef.current = requestAnimationFrame(spin);
      }
      ps.wheelVel = 0;
    } else if (ps.pointers.size === 1) {
      // Pinch -> single-finger transition: re-seed deltas from the
      // remaining pointer so its next move cannot jump. Falls back to pan.
      const rest = [...ps.pointers.values()][0];
      ps.lastX = rest.x;
      ps.lastY = rest.y;
      ps.downX = rest.x;
      ps.downY = rest.y;
      ps.mode = "pan";
    }
  };

  // Precompute subtle inner chord curves connecting calls that share Part 3 recipes
  const innerChords = useMemo(() => {
    const chords: { a: number; b: number; d: string; key: string }[] = [];
    const seen = new Set<string>();
    for (const [, calls] of GRAPH.recipeToCalls.entries()) {
      for (let i = 0; i < calls.length; i++) {
        for (let j = i + 1; j < calls.length; j++) {
          const a = Math.min(calls[i], calls[j]);
          const b = Math.max(calls[i], calls[j]);
          const key = `${a}-${b}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const ga = CALL_GEO_BY_NUM.get(a);
          const gb = CALL_GEO_BY_NUM.get(b);
          if (!ga || !gb) continue;
          // Routed ALONG the chord circle — never through the centre,
          // so chords cannot crisscross hub spokes or stack at endpoints.
          chords.push({
            a,
            b,
            key,
            d: ringArcPath(ga.angle, gb.angle, RADIAL.chordRadius),
          });
        }
      }
    }
    return chords;
  }, []);

  // Determine focused call & cross-part connections (progressive disclosure!)
  const hoverCallNum =
    hoverId?.startsWith("call") && hoverId !== "callInfo"
      ? Number(hoverId.replace("call", ""))
      : null;

  const selectedCallNum =
    selectedId?.startsWith("call") && selectedId !== "callInfo"
      ? Number(selectedId.replace("call", ""))
      : null;

  const activeCallNum = hoverCallNum ?? selectedCallNum;
  const focusId = hoverId ?? selectedId;
  const activeCallGeo = activeCallNum ? CALL_GEO_BY_NUM.get(activeCallNum) : null;
  // Selection draws in with the connection animation; hover is a static
  // preview (opacity transition only) that never restarts a draw.
  const activeFromSelection =
    activeCallNum !== null && selectedCallNum === activeCallNum;
  const hubArcCtrl = activeCallGeo
    ? hubArcControlPoint(activeCallGeo.angle, RADIAL.hubRadius + 23)
    : null;

  // Autoplay (idle only): every connecting line appears ONE BY ONE in turn
  // — each call's hub spoke, cross-arcs and inner chords, in sequence —
  // draw in, hold briefly, fade, move to the next. The moment the user
  // hovers or selects anything, autoplay stops and lines behave exactly
  // as before (that element's connections only).
  type AutoStep =
    | { key: string; kind: "spoke"; geo: (typeof CALL_GEOMETRIES)[number] }
    | { key: string; kind: "arc"; fromX: number; fromY: number; geo: (typeof CALL_GEOMETRIES)[number] }
    | { key: string; kind: "arcD"; d: string }
    | { key: string; kind: "chord"; a: number; b: number };
  const autoSteps = useMemo<AutoStep[]>(() => {
    const steps: AutoStep[] = [];
    const a2 = partAnchor(2)!;
    const a3 = partAnchor(3)!;
    const a4 = partAnchor(4)!;
    for (const cg of CALL_GEOMETRIES) {
      steps.push({ key: `auto-spoke-${cg.num}`, kind: "spoke", geo: cg });
      if ((GRAPH.callToPrinciples.get(cg.num) ?? []).length > 0)
        steps.push({ key: `auto-p2-${cg.num}`, kind: "arc", fromX: a2.x, fromY: a2.y, geo: cg });
      if ((GRAPH.callToRecipes.get(cg.num) ?? []).length > 0)
        steps.push({ key: `auto-p3-${cg.num}`, kind: "arc", fromX: a3.x, fromY: a3.y, geo: cg });
      if ((GRAPH.callToCategories.get(cg.num) ?? []).length > 0)
        steps.push({ key: `auto-p4-${cg.num}`, kind: "arc", fromX: a4.x, fromY: a4.y, geo: cg });
      for (const ch of innerChords)
        if (ch.a === cg.num) steps.push({ key: `auto-chord-${ch.a}-${ch.b}`, kind: "chord", a: ch.a, b: ch.b });
    }
    const from8 = partAnchor(8)!;
    const to8 = { x: 280, y: -378 };
    const cc8 = crossArcControlPoint(from8, to8);
    steps.push({ key: "auto-p8-p1", kind: "arcD", d: `M ${from8.x} ${from8.y} Q ${cc8.x} ${cc8.y} ${to8.x} ${to8.y}` });
    return steps;
  }, [innerChords, partAnchor]);
  const [autoIdx, setAutoIdx] = useState(0);
  const [autoFade, setAutoFade] = useState(false);
  const autoStep = autoSteps.length ? autoSteps[autoIdx % autoSteps.length] : null;
  const idleRef = useRef({ hover: false, selected: false });
  useEffect(() => {
    // Portrait focused-region state has no selectedId yet (the sheet opens
    // only on "Open"), so it must also count as non-idle — otherwise the
    // idle autoplay would fade the focused part's connection arcs.
    const focusedRegion = isPortrait && activePart !== null;
    idleRef.current = {
      hover: hoverId !== null,
      selected: selectedId !== null || focusedRegion,
    };
    if (hoverId !== null || selectedId !== null || focusedRegion)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAutoFade(true);
  }, [hoverId, selectedId, activePart, isPortrait]);
  useEffect(() => {
    if (reducedMotion) return;
    let alive = true;
    let t1: number | undefined;
    let t2: number | undefined;
    let t3: number | undefined;
    const cycle = () => {
      if (!alive) return;
      if (idleRef.current.hover || idleRef.current.selected || document.hidden) {
        t1 = window.setTimeout(cycle, 1200);
        return;
      }
      setAutoFade(false);
      t2 = window.setTimeout(() => {
        if (!alive) return;
        setAutoFade(true);
        t3 = window.setTimeout(() => {
          if (!alive) return;
          setAutoIdx((i) => i + 1);
          t1 = window.setTimeout(cycle, 60);
        }, 420);
      }, 1250);
    };
    t1 = window.setTimeout(cycle, 2400);
    return () => {
      alive = false;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [reducedMotion]);

  // Autoplay card glow: the six cards surrounding the ring take turns
  // glowing/lifting slightly (same treatment as hover), in ring order,
  // only while idle — pauses instantly on any hover/selection.
  const AUTO_CARD_ORDER = [2, 8, 3, 4, 5, 7] as const;
  const [autoCardIdx, setAutoCardIdx] = useState(0);
  useEffect(() => {
    if (reducedMotion) return;
    const iv = window.setInterval(() => {
      if (idleRef.current.hover || idleRef.current.selected || document.hidden) return;
      setAutoCardIdx((i) => i + 1);
    }, 2800);
    return () => window.clearInterval(iv);
  }, [reducedMotion]);
  const autoPart =
    hoverId !== null || selectedId !== null || reducedMotion
      ? null
      : AUTO_CARD_ORDER[autoCardIdx % AUTO_CARD_ORDER.length];

  // Cross-part connection curves for Connections mode or active selection
  const contextualArcs = useMemo(() => {
    const arcs: { key: string; d: string; highlight: boolean; fromSelection: boolean }[] = [];

    // Cross-part arcs terminate at the call's single ring point — the same
    // point the hub spoke ends at — routed outside the ring
    // (geometry.crossArcPath): tangent entry, periphery run, filleted
    // radial entry, collinear with the spoke. Never through the bar band.
    const addArc = (
      fromX: number,
      fromY: number,
      geo: { angle: number },
      key: string,
      highlight: boolean,
    ) => {
      const endAngle = geo.angle + wheelRot;
      const endPt = polarToWorld(endAngle, RADIAL.mainRing);
      arcs.push({
        key,
        d: crossArcPath({ x: fromX, y: fromY }, endPt, endAngle),
        highlight,
        fromSelection:
          highlight && (activeFromSelection || (!activeCallGeo && !focusId && autoStep !== null)),
      });
    };

    if (activeCallGeo) {
      const recipes = GRAPH.callToRecipes.get(activeCallGeo.num) ?? [];
      const cats = GRAPH.callToCategories.get(activeCallGeo.num) ?? [];
      const principles = GRAPH.callToPrinciples.get(activeCallGeo.num) ?? [];

      const a2 = partAnchor(2);
      const a3 = partAnchor(3);
      const a4 = partAnchor(4);
      if (principles.length > 0 && a2) {
        addArc(a2.x, a2.y, activeCallGeo, `arc-p2-${activeCallGeo.num}`, true);
      }
      if (recipes.length > 0 && a3) {
        addArc(a3.x, a3.y, activeCallGeo, `arc-p3-${activeCallGeo.num}`, true);
      }
      if (cats.length > 0 && a4) {
        addArc(a4.x, a4.y, activeCallGeo, `arc-p4-${activeCallGeo.num}`, true);
      }
    } else if (focusId?.startsWith("recipe") && partAnchor(3)) {
      const code = focusId.replace("recipe", "");
      const nums = GRAPH.recipeToCalls.get(code) ?? [];
      const a = partAnchor(3)!;
      for (const n of nums) {
        const cg = CALL_GEO_BY_NUM.get(n);
        if (cg) addArc(a.x, a.y, cg, `arc-r-${code}-${n}`, true);
      }
    } else if (focusId?.startsWith("principle") && partAnchor(2)) {
      const pNum = Number(focusId.replace("principle", ""));
      const nums = GRAPH.principleToCalls.get(pNum) ?? [];
      const a = partAnchor(2)!;
      for (const n of nums) {
        const cg = CALL_GEO_BY_NUM.get(n);
        if (cg) addArc(a.x, a.y, cg, `arc-pr-${pNum}-${n}`, true);
      }
    } else if (focusId?.startsWith("cat") && partAnchor(4)) {
      const cNum = Number(focusId.replace("cat", ""));
      const nums = (GRAPH.categoryToCalls.get(cNum) ?? []).slice(0, 8);
      const a = partAnchor(4)!;
      for (const n of nums) {
        const cg = CALL_GEO_BY_NUM.get(n);
        if (cg) addArc(a.x, a.y, cg, `arc-cat-${cNum}-${n}`, true);
      }
    } else if (
      isPortrait &&
      !focusId &&
      activePart !== null &&
      (activePart === 2 || activePart === 3 || activePart === 4) &&
      (viewMode === "region" || viewMode === "drills" || viewMode === "connections")
    ) {
      // Portrait focused region (State B): the active part's own cross-part
      // arcs to its linked calls, anchored on the compact node's inner edge.
      // Subtle while focused; the Connections toggle raises them to full
      // highlight. Desktop wide mode is unchanged (no arc draw here).
      const anchor = partAnchor(activePart);
      if (anchor) {
        const linked = new Set<number>();
        if (activePart === 2) {
          for (const nums of GRAPH.principleToCalls.values())
            for (const n of nums) linked.add(n);
        } else if (activePart === 3) {
          for (const nums of GRAPH.recipeToCalls.values())
            for (const n of nums) linked.add(n);
        } else {
          for (const nums of GRAPH.categoryToCalls.values())
            for (const n of nums.slice(0, 3)) linked.add(n);
        }
        const bright = viewMode === "connections";
        for (const n of [...linked].sort((x, y) => x - y).slice(0, 14)) {
          const cg = CALL_GEO_BY_NUM.get(n);
          if (!cg) continue;
          const before = arcs.length;
          addArc(anchor.x, anchor.y, cg, `parcf-${activePart}-${n}`, bright);
          if (arcs.length > before && !bright) {
            arcs[before] = { ...arcs[before], highlight: false, fromSelection: false };
          }
        }
      }
    } else if (autoStep?.kind === "arc") {
      // Idle autoplay: this step's single cross-arc, then the next.
      addArc(autoStep.fromX, autoStep.fromY, autoStep.geo, `autoplay-${autoIdx}-${autoStep.key}`, true);
    } else if (autoStep?.kind === "arcD") {
      arcs.push({
        key: `autoplay-${autoIdx}-${autoStep.key}`,
        d: autoStep.d,
        highlight: true,
        fromSelection: true,
      });
    } else if (viewMode === "connections") {
      // Show curated representative cross-part connections in Connections View without visual clutter
      const a3 = partAnchor(3);
      if (a3) {
        for (const [code, nums] of GRAPH.recipeToCalls.entries()) {
          for (const n of nums.slice(0, 2)) {
            const cg = CALL_GEO_BY_NUM.get(n);
            if (cg) addArc(a3.x, a3.y, cg, `conn-r-${code}-${n}`, false);
          }
        }
      }
      const from = partAnchor(8);
      if (from) {
        const to = { x: 280, y: -378 };
        const cc = crossArcControlPoint(from, to);
        arcs.push({
          key: "conn-p8-p1",
          d: `M ${from.x} ${from.y} Q ${cc.x} ${cc.y} ${to.x} ${to.y}`,
          highlight: false,
          fromSelection: false,
        });
      }
    }

    return arcs;
  }, [activeCallGeo, activeFromSelection, focusId, viewMode, wheelRot, autoStep, autoIdx, activePart, isPortrait, partAnchor]);

  const hoverLabelText = useMemo(() => {
    if (!hoverId) return null;
    if (hoverId.startsWith("call") && hoverId !== "callInfo") {
      const n = Number(hoverId.replace("call", ""));
      const call = content.part6.calls[n - 1];
      return call ? `C${String(n).padStart(2, "0")} · ${call.title} (${call.segmentLines} source lines)` : null;
    }
    if (hoverId.startsWith("step")) {
      const n = Number(hoverId.replace("step", ""));
      const st = content.part1.steps[n - 1];
      return st ? `Part 1 · Step ${n}: ${st.do}` : null;
    }
    if (hoverId.startsWith("principle")) {
      const n = Number(hoverId.replace("principle", ""));
      const pr = content.part2.principles[n - 1];
      return pr ? `Part 2 · Principle ${n}: ${pr.title}` : null;
    }
    if (hoverId.startsWith("recipe")) {
      const code = hoverId.replace("recipe", "");
      const r = content.part3.recipes.find((x) => x.code === code);
      return r ? `Part 3 · Recipe ${r.code}: ${r.title}` : null;
    }
    if (hoverId.startsWith("cat")) {
      const n = Number(hoverId.replace("cat", ""));
      const cat = content.part4.categories[n - 1];
      return cat ? `Part 4 · ${cat.name} (${cat.phrases.length} phrases)` : null;
    }
    if (hoverId.startsWith("pair")) {
      const n = Number(hoverId.replace("pair", ""));
      const p = content.part5.pairs[n - 1];
      return p ? `Part 5 · Pair ${n}: ${p.do}` : null;
    }
    if (hoverId.startsWith("drill")) {
      const code = hoverId.replace("drill", "");
      const d = content.part7.drills.find((x) => x.code === code);
      return d ? `Part 7 · Drill ${d.code}: ${d.title} (NEW PRACTICE TEXT)` : null;
    }
    if (hoverId === "refTable") return "Part 3 · Objection & Rejection Reference Table (13 rows)";
    if (hoverId === "callInfo") return "Part 6 · Browse all 33 Real Cold Calls";
    if (hoverId.startsWith("part")) {
      const p = Number(hoverId.replace("part", ""));
      return SECTION_LAYOUTS[p]?.title ?? null;
    }
    return null;
  }, [hoverId]);

  // Subtle dotted bottom wave points for atmospheric depth matching screenshot
  const bottomWaveDots = useMemo(() => {
    const dots: { x: number; y: number; o: number }[] = [];
    for (let i = 0; i <= 54; i++) {
      const x = (i / 54) * 100;
      const y1 = 93 + Math.sin(i * 0.22) * 2.5;
      const y2 = 95.5 + Math.cos(i * 0.19) * 2;
      dots.push({ x, y: y1, o: 0.25 + (i % 3) * 0.08 });
      dots.push({ x, y: y2, o: 0.16 + (i % 4) * 0.05 });
    }
    return dots;
  }, []);

  const worldTransform = `translate(${size.w / 2}, ${size.h / 2}) scale(${camera.zoom}) translate(${-camera.x}, ${-camera.y})`;
  const wheelTransform = `rotate(${((wheelRot * 180) / Math.PI).toFixed(3)} 0 0)`;

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden touch-none select-none bg-[var(--bg)]"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClickCapture={(e) => {
        // A pan that crossed the drag threshold must not activate the
        // node under the release point.
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement).closest("[data-node-id]")) return;
        onResetFit();
      }}
    >
      {/* Layer 0: Subtle Atmospheric Grid, Vignette & Dotted Bottom Wave.
          Recedes (focus mask) whenever a selection is active. */}
      <svg
        className="pointer-events-none absolute inset-0 z-0 h-full w-full"
        style={{ opacity: selectedId ? 0.4 : 1, transition: "opacity 300ms ease" }}
        preserveAspectRatio="none"
        viewBox="0 0 100 100"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="canvasVignette" cx="50%" cy="48%" r="62%">
            <stop offset="0%" stopColor="var(--gold)" stopOpacity="0.06" />
            <stop offset="55%" stopColor="var(--bg-2)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--bg)" stopOpacity="0.95" />
          </radialGradient>
          <radialGradient id="coolHaze" cx="80%" cy="16%" r="78%">
            <stop offset="0%" stopColor="#0f766e" stopOpacity="0.08" />
            <stop offset="45%" stopColor="#0f766e" stopOpacity="0.035" />
            <stop offset="75%" stopColor="#0f766e" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="100" height="100" fill="url(#canvasVignette)" />
        <rect x="0" y="0" width="100" height="100" fill="url(#coolHaze)" />
        {/* Delicate upper constellation lines */}
        <g className="constellation-lines" stroke="var(--gold)" strokeOpacity="0.09" strokeWidth="0.12">
          <line x1="2" y1="6" x2="14" y2="14" />
          <line x1="14" y1="14" x2="22" y2="5" />
          <line x1="84" y1="7" x2="95" y2="15" />
          <line x1="78" y1="12" x2="84" y2="7" />
        </g>
        {/* Bottom dotted topographic wave */}
        <g fill="var(--gold)">
          {bottomWaveDots.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r="0.17" fillOpacity={d.o} />
          ))}
        </g>
      </svg>

      {/* Main Interactive World SVG (Single Coordinate System) */}
      <svg
        className="relative z-10 h-full w-full cursor-grab active:cursor-grabbing"
        viewBox={`0 0 ${size.w} ${size.h}`}
        role="img"
        aria-label="Cold Calling Playbook Radial Knowledge Canvas"
      >
        <defs>
          <pattern id="techGrid" width="44" height="44" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.85" fill="var(--gold)" fillOpacity="0.14" />
          </pattern>
          <radialGradient id="hubBg" cx="50%" cy="42%" r="58%">
            <stop offset="0%" stopColor="var(--panel-elev)" stopOpacity="0.62" />
            <stop offset="100%" stopColor="var(--bg)" stopOpacity="0.62" />
          </radialGradient>
          <radialGradient id="callHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--gold-bright)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
          </radialGradient>
          <filter id="pbCardGlow" x="-40%" y="-60%" width="180%" height="220%">
            <feDropShadow dx="0" dy="2" stdDeviation="16" floodColor="#0f766e" floodOpacity="0.24" />
          </filter>
          <linearGradient id="cardGlass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: "var(--panel-elev)" }} stopOpacity="0.97" />
            <stop offset="100%" style={{ stopColor: "var(--panel)" }} stopOpacity="0.82" />
          </linearGradient>
          <radialGradient id="cardWash" cx="50%" cy="0%" r="85%">
            <stop offset="0%" style={{ stopColor: "var(--gold)" }} stopOpacity="0.26" />
            <stop offset="60%" style={{ stopColor: "var(--gold)" }} stopOpacity="0.09" />
            <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="flareGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#c9e8e4" stopOpacity="0.55" />
            <stop offset="25%" stopColor="var(--gold)" stopOpacity="0.26" />
            <stop offset="60%" stopColor="var(--gold)" stopOpacity="0.08" />
            <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g transform={worldTransform}>
          {/* World technical dot grid */}
          <rect
            x={-1100}
            y={-850}
            width={2200}
            height={1700}
            fill="url(#techGrid)"
            opacity={selectedId ? 0.35 : 1}
            style={{ transition: "opacity 300ms ease" }}
            pointerEvents="none"
          />

          {/* LAYER 1: Outer Navigation Boundary & Rotating Technical Orbit */}
          <circle
            cx={0}
            cy={0}
            r={RADIAL.outerGuide}
            fill="none"
            stroke="var(--gold)"
            strokeOpacity={0.14}
            strokeWidth={0.9}
            strokeDasharray="3 6"
          />
          <circle
            cx={0}
            cy={0}
            r={RADIAL.outerRing}
            fill="none"
            stroke="var(--gold)"
            strokeOpacity={isPortrait ? 0.42 : 0.26}
            strokeWidth={isPortrait ? 2 : 1}
            pathLength={100}
            className="ring-draw"
          />
          <g className={reducedMotion ? "" : "orbit-spin"} pointerEvents="none">
            <circle
              cx={0}
              cy={0}
              r={RADIAL.outerRing}
              fill="none"
              stroke="var(--gold-bright)"
              strokeOpacity={0.42}
              strokeWidth={1.8}
              strokeDasharray="64 420"
            />
            <circle cx={0} cy={-RADIAL.outerRing} r={2.8} fill="var(--gold-bright)" fillOpacity={0.85} />
          </g>

          {/* Rotating wheel group A: guides + chords (cross-arcs stay outside,
              their card endpoints must not rotate — see addArc) */}
          <g transform={wheelTransform}>
          {/* LAYER 2: Fine Radial Guide Lines & Concentric Inner Orbits */}
          <circle
            cx={0}
            cy={0}
            r={RADIAL.innerGuideRadius}
            fill="none"
            stroke="var(--gold)"
            strokeOpacity={0.2}
            strokeWidth={0.8}
          />
          <circle
            cx={0}
            cy={0}
            r={RADIAL.chordRadius}
            fill="none"
            stroke="var(--gold)"
            strokeOpacity={0.14}
            strokeWidth={0.8}
            strokeDasharray="2 4"
          />

          {CALL_GEOMETRIES.map((cg) => {
            const p1 = polarToWorld(cg.angle, RADIAL.innerGuideRadius);
            const p2 = polarToWorld(cg.angle, RADIAL.mainRing);
            const isActive = activeCallNum === cg.num;
            return (
              <line
                key={`guide-${cg.num}`}
                pointerEvents="none"
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="var(--gold)"
                strokeOpacity={isActive ? 0.5 : selectedId ? 0.04 : 0.1}
                strokeWidth={isActive ? 1.1 : 0.6}
              />
            );
          })}

          {/* LAYER 3: Inner Network Chord Paths (Progressive Disclosure).
              Portrait at low zoom reduces secondary density further; detail
              returns as the user zooms in (see also call labels below). */}
          <g pointerEvents="none">
            {innerChords.map((ch) => {
              const isLinked =
                activeCallNum !== null
                  ? ch.a === activeCallNum || ch.b === activeCallNum
                  : autoStep?.kind === "chord"
                    ? ch.a === autoStep.a && ch.b === autoStep.b
                    : false;
              const portraitLowZoom =
                isPortrait && camera.zoom < fitZoom * 1.5 && activeCallNum === null;
              const opacity =
                (activeCallNum !== null
                  ? isLinked
                    ? 0.62
                    : 0.04
                  : autoStep?.kind === "chord"
                    ? isLinked
                      ? autoFade
                        ? 0.13
                        : 0.62
                      : 0.13
                    : viewMode === "connections"
                      ? 0.28
                      : 0.13) * (portraitLowZoom ? 0.45 : 1);
              return (
                <path
                  key={ch.key}
                  d={ch.d}
                  fill="none"
                  stroke={isLinked ? "var(--gold-bright)" : "var(--gold)"}
                  strokeOpacity={opacity}
                  strokeWidth={isLinked ? 1.25 : 0.7}
                />
              );
            })}
          </g>

          </g>

          {/* Cross-part Contextual Connection Arcs (endpoints follow wheelRot).
              Autoplay arcs fade via group opacity; selected arcs stay lit. */}
          <g
            pointerEvents="none"
            style={{
              opacity: focusId || (isPortrait && activePart !== null) ? 1 : autoFade ? 0 : 1,
              transition: "opacity 400ms ease",
            }}
          >
            {contextualArcs.map((arc) => (
              <path
                key={arc.key}
                d={arc.d}
                fill="none"
                pathLength={100}
                className={
                  arc.highlight && arc.fromSelection
                    ? "conn-draw"
                    : "transition-opacity duration-300"
                }
                stroke={arc.highlight ? "var(--gold-bright)" : "var(--gold)"}
                strokeOpacity={arc.highlight ? 0.78 : 0.35}
                strokeWidth={arc.highlight ? 1.2 : 0.85}
                strokeDasharray={arc.highlight ? undefined : "4 4"}
              />
            ))}
          </g>

          {/* Rotating wheel group B: main ring, bars, hub arc, call markers */}
          <g transform={wheelTransform}>
          {/* LAYER 4: Main Circular Data Ring */}
          <circle
            cx={0}
            cy={0}
            r={RADIAL.mainRing}
            fill="none"
            stroke="var(--gold)"
            strokeOpacity={isPortrait ? 0.68 : 0.5}
            strokeWidth={isPortrait ? 2.4 : 1.4}
            pathLength={100}
            className="ring-draw"
            style={{ animationDelay: "150ms" }}
          />
          <circle
            cx={0}
            cy={0}
            r={RADIAL.mainRing - 4}
            fill="none"
            stroke="var(--gold)"
            strokeOpacity={0.18}
            strokeWidth={0.8}
          />

          {/* LAYER 5: 33 Radial Data Histogram Bar Clusters */}
          <g pointerEvents="none" className="reveal-fade" style={{ animationDelay: "250ms" }}>
            {CALL_GEOMETRIES.map((cg) => {
              const isSel = activeCallNum === cg.num;
              const isDim = !isSel && (activeCallNum !== null || selectedId !== null);
              const spread = 0.075;
              return (
                <g key={`bars-${cg.num}`}>
                  {Array.from({ length: cg.barCount }, (_, bi) => {
                    const offset =
                      cg.barCount === 1 ? 0 : (bi / (cg.barCount - 1) - 0.5) * spread;
                    const a = cg.angle + offset;
                    // Subtle tapered silhouette for each cluster
                    const centerFactor = 1 - Math.abs(offset / spread) * 0.48;
                    const rIn = RADIAL.barOuter - cg.barReach * centerFactor;
                    const pOut = polarToWorld(a, RADIAL.barOuter);
                    const pIn = polarToWorld(a, rIn);
                    return (
                      <line
                        key={bi}
                        x1={pOut.x}
                        y1={pOut.y}
                        x2={pIn.x}
                        y2={pIn.y}
                        stroke={isSel ? "var(--gold-bright)" : "var(--gold)"}
                        strokeOpacity={isSel ? 0.95 : isDim ? 0.25 : 0.65}
                        strokeWidth={isSel ? 2.1 : 1.5}
                        strokeLinecap="round"
                      />
                    );
                  })}
                </g>
              );
            })}
          </g>

          {/* Active Call Hub-to-Node Curved Path: exact hub centre (0,0) to
              the call's ring point. Draws in on selection; hover previews
              statically without restarting the draw. */}
          {activeCallGeo && hubArcCtrl && (
            <path
              key={`hub-arc-${activeFromSelection ? "sel" : "hov"}-${activeCallGeo.num}`}
              d={`M 0 0 Q ${hubArcCtrl.x} ${hubArcCtrl.y} ${activeCallGeo.ringPoint.x} ${activeCallGeo.ringPoint.y}`}
              fill="none"
              pathLength={100}
              className={activeFromSelection ? "conn-draw" : "transition-opacity duration-300"}
              stroke="var(--gold-bright)"
              strokeOpacity={activeFromSelection ? 0.92 : 0.5}
              strokeWidth={activeFromSelection ? 1.5 : 1.1}
              pointerEvents="none"
            />
          )}

          {/* Autoplay spoke step (idle only, one line at a time) */}
          {autoStep?.kind === "spoke" && !activeCallGeo && (
            <path
              key={`auto-hub-${autoIdx}-${autoStep.geo.num}`}
              d={`M 0 0 Q ${hubArcControlPoint(autoStep.geo.angle, RADIAL.hubRadius + 23).x} ${hubArcControlPoint(autoStep.geo.angle, RADIAL.hubRadius + 23).y} ${autoStep.geo.ringPoint.x} ${autoStep.geo.ringPoint.y}`}
              fill="none"
              pathLength={100}
              className="conn-draw"
              stroke="var(--gold-bright)"
              strokeOpacity={0.75}
              strokeWidth={1.2}
              style={{
                opacity: autoFade ? 0 : 1,
                transition: "opacity 400ms ease",
              }}
              pointerEvents="none"
            />
          )}

          {/* LAYER 6: 33 Call Markers & Identifiers */}
          {CALL_GEOMETRIES.map((cg) => {
            const id = `call${cg.num}`;
            const isSel = selectedCallNum === cg.num;
            const isHov = hoverId === id;
            const isActive = isSel || isHov;
            const call = content.part6.calls[cg.num - 1];
            return (
              <g
                key={id}
                role="button"
                tabIndex={0}
                data-node-id={id}
                aria-label={`Call ${cg.num}: ${call?.title ?? cg.code}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectNode(id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    onSelectNode(id);
                  }
                }}
                onMouseEnter={() => setHoverId(id)}
                onMouseLeave={() => setHoverId(null)}
                className="reveal-fade cursor-pointer outline-none"
                style={{ animationDelay: `${200 + cg.num * 14}ms` }}
              >
                {/* Invisible hit wedge covering bar, dot & label */}
                <line
                  x1={cg.ringPoint.x}
                  y1={cg.ringPoint.y}
                  x2={cg.labelPoint.x}
                  y2={cg.labelPoint.y}
                  stroke="transparent"
                  strokeWidth={24}
                  strokeLinecap="round"
                />
                <circle cx={cg.ringPoint.x} cy={cg.ringPoint.y} r={16} fill="transparent" />
                <circle cx={cg.labelPoint.x} cy={cg.labelPoint.y} r={18} fill="transparent" />

                {/* Ring Node Dot */}
                {isActive && (
                  <circle
                    cx={cg.ringPoint.x}
                    cy={cg.ringPoint.y}
                    r={12}
                    fill="url(#callHalo)"
                  />
                )}
                <circle
                  cx={cg.ringPoint.x}
                  cy={cg.ringPoint.y}
                  r={isActive ? 4.8 : 2.8}
                  fill={isSel ? "var(--gold-bright)" : "var(--panel)"}
                  stroke={isActive ? "var(--gold-bright)" : "var(--gold)"}
                  strokeWidth={isActive ? 1.8 : 1.1}
                />

                {/* Label Badge at Call Orbit */}
                {isActive && (
                  <circle
                    cx={cg.labelPoint.x}
                    cy={cg.labelPoint.y}
                    r={17}
                    fill="url(#callHalo)"
                  />
                )}
                {isActive && (
                  <circle
                    cx={cg.labelPoint.x}
                    cy={cg.labelPoint.y}
                    r={12.5}
                    fill={isSel ? "var(--panel-elev)" : "var(--panel)"}
                    stroke="var(--gold-bright)"
                    strokeWidth={1.6}
                  />
                )}
                {/* Portrait phones hide call codes at overview zoom (they
                    would render at ~3px); they return when zoomed in or
                    when the call is active. Desktop always shows them. */}
                {!(isPortrait && !isActive && camera.zoom < fitZoom * 1.7) && (
                  <text
                    x={cg.labelPoint.x}
                    y={cg.labelPoint.y + 3.5}
                    transform={`rotate(${((-wheelRot * 180) / Math.PI).toFixed(3)} ${cg.labelPoint.x} ${cg.labelPoint.y})`}
                    textAnchor="middle"
                    className="font-mono-tech"
                    fontSize={isActive ? 12.5 : 11.5}
                    fontWeight={isActive ? 700 : 600}
                    fill={isActive ? "var(--gold-bright)" : "var(--fg)"}
                    fillOpacity={activeCallNum !== null && !isActive ? 0.68 : 0.94}
                  >
                    {cg.code}
                  </text>
                )}
              </g>
            );
          })}

          </g>

          {/* LAYER 7: Central Hub (Part 6 · 33 Real Cold Calls) */}
          <g
            role="button"
            tabIndex={0}
            data-node-id="callInfo"
            aria-label="Part 6: 33 Real Cold Calls — 1,092 Lines. Click to browse all 33 calls."
            onClick={(e) => {
              e.stopPropagation();
              onSelectNode("callInfo");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                onSelectNode("callInfo");
              }
            }}
            onMouseEnter={() => setHoverId("callInfo")}
            onMouseLeave={() => setHoverId(null)}
            className="reveal-svg cursor-pointer outline-none"
            style={{ animationDelay: "320ms" }}
          >
            {/* Portrait phones render the hub content at 1.55× (same world
                centre, same camera): at portrait fit zoom the desktop hub
                type would land at ~6px. The inner group carries the scale
                so the CSS hover lift on the button group cannot drop it. */}
            <g transform={isPortrait ? "scale(1.55)" : undefined}>
            <circle
              cx={0}
              cy={0}
              r={RADIAL.hubRadius + 10}
              fill="none"
              className={reducedMotion ? "" : "ambient-breath"}
              stroke="var(--gold)"
              strokeOpacity={0.22}
              strokeWidth={1}
            />
            <circle
              cx={0}
              cy={0}
              r={RADIAL.hubRadius}
              fill="url(#hubBg)"
              filter={
                hoverId === "callInfo" || activePart === 6
                  ? "url(#pbCardGlow)"
                  : undefined
              }
              stroke={
                hoverId === "callInfo" || activePart === 6
                  ? "rgba(240, 235, 221, 0.55)"
                  : "var(--line-strong)"
              }
              strokeWidth={1.6}
            />
            <circle
              cx={0}
              cy={0}
              r={RADIAL.hubRadius - 6}
              fill="none"
              stroke="var(--gold)"
              strokeOpacity={0.24}
              strokeWidth={0.8}
            />

            {/* Phone Icon at Top of Hub */}
            <g
              transform="translate(-10, -68)"
              stroke="var(--gold-bright)"
              strokeWidth="1.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5.5 3h2.8l1.2 4-1.8 1.6a9.5 9.5 0 0 0 4 4l1.6-1.8 4 1.2v2.8a1.8 1.8 0 0 1-2 1.8A12.5 12.5 0 0 1 3.7 5a1.8 1.8 0 0 1 1.8-2z" />
            </g>

            <text
              x={0}
              y={-26}
              textAnchor="middle"
              className="font-serif"
              fontSize={14}
              fontWeight={600}
              fill="var(--gold)"
            >
              Part 6
            </text>
            <text
              x={0}
              y={-1}
              textAnchor="middle"
              className="font-serif"
              fontSize={23}
              fontWeight={600}
              fill="var(--fg)"
            >
              33 Real
            </text>
            <text
              x={0}
              y={23}
              textAnchor="middle"
              className="font-serif"
              fontSize={23}
              fontWeight={600}
              fill="var(--fg)"
            >
              Cold Calls
            </text>
            <text
              x={0}
              y={45}
              textAnchor="middle"
              className="font-serif"
              fontSize={13}
              fontStyle="italic"
              fill="var(--fg-secondary)"
            >
              {activeCallGeo
                ? `${activeCallGeo.code} · ${activeCallGeo.segmentLines} source lines`
                : "1,092 Lines"}
            </text>

            {/* Delicate Audio Waveform Motif */}
            <g transform="translate(0, 66)">
              {WAVEFORM_HEIGHTS.map((wh, idx) => {
                const bx = (idx - 5) * 4.5;
                return (
                  <line
                    key={idx}
                    x1={bx}
                    y1={-wh / 2}
                    x2={bx}
                    y2={wh / 2}
                    stroke="var(--gold)"
                    strokeOpacity={0.75}
                    strokeWidth={1.6}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
            </g>
          </g>

          {/* LAYER 8: All 8 Section Nodes & Custom Data Motifs */}
          <SectionMotifs
            activePart={activePart}
            selectedId={selectedId}
            hoverId={hoverId}
            viewMode={viewMode}
            onSelectNode={onSelectNode}
            onHoverNode={setHoverId}
            reducedMotion={reducedMotion}
            autoPart={autoPart}
            layoutMode={layoutMode}
          />
        </g>
      </svg>

      {/* LAYER 9: Hover Detail Pill (Non-intrusive, bottom center) */}
      {hoverLabelText && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 hidden max-w-[min(560px,85%)] -translate-x-1/2 truncate rounded-full border border-[var(--line-strong)] bg-[var(--panel-glass)] px-4 py-1.5 text-[12px] font-medium text-[var(--fg)] shadow-lg backdrop-blur-md md:block">
          {hoverLabelText}
        </div>
      )}
    </div>
  );
}
