"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { content, type MapNode } from "@/lib/model";
import {
  CALL_GEOMETRIES,
  CALL_GEO_BY_NUM,
  hubArcControlPoint,
  polarToWorld,
  ringArcPath,
  SECTION_LAYOUTS,
  STAGE_SHORT_LABELS,
  type ViewMode,
} from "@/lib/geometry";
import { GRAPH } from "@/lib/relationships";
import {
  clampNum as clamp,
  panBy,
  zoomAtPoint,
  type CameraState,
} from "@/lib/camera";
import ContextPanel from "./ContextPanel";
import { SidebarContent } from "./Sidebar";
import { HelpIcon, PartIcon, SearchIcon } from "./PlaybookIcons";

interface MobileShellProps {
  activePart: number | null;
  selectedNode: MapNode | null;
  cycle: MapNode[];
  cycleIndex: number;
  viewMode: ViewMode;
  reducedMotion: boolean;
  onSelectOverview: () => void;
  onSelectPart: (part: number) => void;
  onSelectNode: (id: string) => void;
  onClosePanel: () => void;
  onPrev: () => void;
  onNext: () => void;
  onOpenSearch: () => void;
  onOpenHelp: () => void;
}

type SheetSnap = "peek" | "expanded" | "full";

/** Mobile radial zoom range (zoom 1 = fit). Same clamp helper as desktop. */
const RADIAL_ZOOM_RANGE = { min: 0.85, max: 2.6 };
const RADIAL_PAN_BOUNDS = { minX: -135, maxX: 135, minY: -135, maxY: 135 };

export default function MobileShell({
  activePart,
  selectedNode,
  cycle,
  cycleIndex,
  viewMode,
  reducedMotion,
  onSelectOverview,
  onSelectPart,
  onSelectNode,
  onClosePanel,
  onPrev,
  onNext,
  onOpenSearch,
  onOpenHelp,
}: MobileShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>("expanded");
  const [sheetDragY, setSheetDragY] = useState(0);
  const [isDraggingSheet, setIsDraggingSheet] = useState(false);
  const [isDraggingRadial, setIsDraggingRadial] = useState(false);

  // Mobile interactive radial pan & zoom state
  const [radCam, setRadCam] = useState<CameraState>({ x: 0, y: 0, zoom: 1 });
  const radCamRef = useRef(radCam);
  useEffect(() => {
    radCamRef.current = radCam;
  }, [radCam]);

  // Synchronous ref+state update for gesture handlers (no stale poses).
  const updateRadCam = useCallback((next: CameraState) => {
    radCamRef.current = next;
    setRadCam(next);
  }, []);

  // Radial tap selection: same router as desktop, plus a small lift so the
  // tapped call stays clear of the bottom sheet.
  const selectRadial = useCallback(
    (id: string) => {
      onSelectNode(id);
      if (id.startsWith("call") && id !== "callInfo") {
        const cur = radCamRef.current;
        updateRadCam({ ...cur, y: clamp(cur.y + 36, -135, 135) });
      }
    },
    [onSelectNode, updateRadCam],
  );

  const scrollMainRef = useRef<HTMLElement>(null);
  const regionsSectionRef = useRef<HTMLDivElement>(null);

  // Reset sheet snap cleanly whenever a new node opens
  useEffect(() => {
    if (selectedNode) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSheetSnap("expanded");
      setSheetDragY(0);
    }
  }, [selectedNode?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Close drawer on Escape
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  // Radial touch drag-to-pan + pinch-to-zoom
  const radPointers = useRef<{
    map: Map<number, { x: number; y: number }>;
    downX: number;
    downY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
    pinchDist: number;
    pinchMid: { x: number; y: number };
  }>({
    map: new Map(),
    downX: 0,
    downY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
    pinchDist: 0,
    pinchMid: { x: 0, y: 0 },
  });

  const onRadialPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const rp = radPointers.current;
    rp.map.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (rp.map.size === 1) {
      rp.downX = e.clientX;
      rp.downY = e.clientY;
      rp.lastX = e.clientX;
      rp.lastY = e.clientY;
      rp.moved = false;
    } else if (rp.map.size === 2) {
      const pts = [...rp.map.values()];
      rp.pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      rp.pinchMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
    }
  };

  const onRadialPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rp = radPointers.current;
    if (!rp.map.has(e.pointerId)) return;
    rp.map.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (rp.map.size > 2) return;

    // The SVG world is 350 viewBox units wide; convert screen px into that
    // unit space so the shared anchor math (lib/camera) is exact.
    const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
    const u = rect.width > 0 ? 350 / rect.width : 1;

    if (rp.map.size === 2) {
      const pts = [...rp.map.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      if (rp.pinchDist > 0) {
        // Zoom about the finger midpoint and pan with its translation.
        let next = zoomAtPoint(
          radCamRef.current,
          { x: (mid.x - rect.left) * u, y: (mid.y - rect.top) * u },
          { w: 350, h: 350 },
          dist / rp.pinchDist,
          RADIAL_ZOOM_RANGE,
        );
        next = panBy(next, (mid.x - rp.pinchMid.x) * u, (mid.y - rp.pinchMid.y) * u, RADIAL_PAN_BOUNDS);
        // Returning toward fit decays the offset back to centre instead
        // of stranding the map off-centre with pan disabled.
        if (next.zoom <= 1.02) {
          const k = next.zoom / 1.02;
          next = { x: next.x * k, y: next.y * k, zoom: next.zoom };
        }
        updateRadCam(next);
        rp.pinchDist = dist;
        rp.moved = true;
        setIsDraggingRadial(true);
      }
      rp.pinchMid = mid;
      return;
    }

    const dx = (e.clientX - rp.lastX) * u;
    const dy = (e.clientY - rp.lastY) * u;
    if (!rp.moved && Math.hypot(e.clientX - rp.downX, e.clientY - rp.downY) > 6) {
      rp.moved = true;
      setIsDraggingRadial(true);
    }
    if (rp.moved && radCamRef.current.zoom > 1.02) {
      updateRadCam(panBy(radCamRef.current, dx, dy, RADIAL_PAN_BOUNDS));
    }
    rp.lastX = e.clientX;
    rp.lastY = e.clientY;
  };

  const onRadialPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const rp = radPointers.current;
    rp.map.delete(e.pointerId);
    if (rp.map.size === 0) {
      // NOTE: `moved` is intentionally NOT reset here — the click event
      // fires after pointer-up and must still see it. It resets on the
      // next pointer-down (size===1 branch), so tap-after-drag is
      // correctly suppressed.
      setIsDraggingRadial(false);
    } else if (rp.map.size === 1) {
      // Pinch -> single-finger: re-seed deltas from the remaining pointer.
      const rest = [...rp.map.values()][0];
      rp.lastX = rest.x;
      rp.lastY = rest.y;
      rp.downX = rest.x;
      rp.downY = rest.y;
    }
  };

  // Bottom sheet swipe drag handler
  const sheetDragStartY = useRef<number | null>(null);
  const onSheetTouchStart = (e: React.TouchEvent) => {
    sheetDragStartY.current = e.touches[0]?.clientY ?? null;
    setIsDraggingSheet(true);
  };
  const onSheetTouchMove = (e: React.TouchEvent) => {
    if (sheetDragStartY.current === null) return;
    const dy = (e.touches[0]?.clientY ?? 0) - sheetDragStartY.current;
    setSheetDragY(clamp(dy, -180, 320));
  };
  const onSheetTouchEnd = () => {
    setIsDraggingSheet(false);
    if (sheetDragY < -55) {
      setSheetSnap((prev) => (prev === "peek" ? "expanded" : "full"));
    } else if (sheetDragY > 110) {
      if (sheetSnap === "full") {
        setSheetSnap("expanded");
      } else if (sheetSnap === "expanded") {
        setSheetSnap("peek");
      } else {
        onClosePanel();
      }
    }
    sheetDragStartY.current = null;
    setSheetDragY(0);
  };

  const toggleSheetSnap = useCallback(() => {
    setSheetSnap((prev) =>
      prev === "peek" ? "expanded" : prev === "expanded" ? "full" : "peek",
    );
  }, []);

  // Precompute subtle inner chord curves for mobile radial visualization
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
          chords.push({ a, b, key, d: ringArcPath(ga.angle, gb.angle, 82) });
        }
      }
    }
    return chords;
  }, []);

  const selectedCallNum = selectedNode?.kind === "call" ? selectedNode.index : null;
  const activeCallGeo = selectedCallNum ? CALL_GEO_BY_NUM.get(selectedCallNum) : null;
  const activeStepNum = selectedNode?.kind === "step" ? selectedNode.index : 4;

  const sheetHeightClass =
    sheetSnap === "full"
      ? "h-[92dvh]"
      : sheetSnap === "expanded"
        ? "h-[76dvh]"
        : "h-[46dvh]";

  const cardParts: { part: number; title: string; sub: string; nodeId: string }[] = [
    { part: 2, title: "Core Principles", sub: "10 key habits", nodeId: "part2" },
    { part: 8, title: "One-Page Reference", sub: "8 quick cards", nodeId: "part8" },
    { part: 3, title: "Objection & Rejection", sub: "8 recipes + table", nodeId: "part3" },
    { part: 4, title: "Phrase Bank", sub: "6 cats · 37 phrases", nodeId: "part4" },
    { part: 5, title: "Do's and Don'ts", sub: "12 practical pairs", nodeId: "part5" },
    { part: 7, title: "Rejection Drills", sub: "8 scenarios · NEW", nodeId: "drillA" },
  ];

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[var(--bg)] text-[var(--fg)] md:hidden">
      {/* LAYER 1: Compact Top Navigation */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--line)]/70 bg-[var(--bg-2)]/95 px-3 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] backdrop-blur-md">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open playbook navigation"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[var(--fg)] transition active:scale-95"
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectOverview();
            setRadCam({ x: 0, y: 0, zoom: 1 });
          }}
          className="min-w-0 text-center"
        >
          <span className="block font-serif text-[15px] font-semibold uppercase tracking-[0.06em] leading-[1.06] text-[var(--fg)]">
            COLD CALLING
            <br />
            PLAYBOOK
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search playbook"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[var(--gold)] transition active:scale-95"
        >
          <SearchIcon size={18} />
        </button>
      </header>

      {/* LAYER 2: Interactive Mobile Canvas & Regions */}
      <main
        ref={scrollMainRef}
        className="playbook-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 pb-5 pt-3"
      >
        {/* Summary pill */}
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--panel)]/85 px-4 py-1 font-mono-tech text-[10px] font-medium tracking-[0.18em] text-[var(--fg-secondary)]">
            <span>8 PARTS</span>
            <span className="text-[var(--gold)]">•</span>
            <span>33 CALLS</span>
            <span className="text-[var(--gold)]">•</span>
            <span>8 DRILLS</span>
          </div>
        </div>

        {/* Part 1: Horizontal 8-Step Journey */}
        <section aria-label="Part 1: Anatomy of a Cold Call" className="mt-3.5">
          <div className="flex items-center justify-center gap-1.5">
            <PartIcon part={1} size={15} className="text-[var(--gold)]" />
            <h1 className="font-serif text-[17px] font-semibold text-[var(--fg)]">
              Part 1 · Anatomy of a Cold Call
            </h1>
          </div>
          <p className="mt-0.5 text-center font-serif text-[12px] italic text-[var(--gold)]">
            The 8-step structure every call follows
          </p>

          <div className="relative mt-2.5 px-0.5">
            {/* Horizontal connecting line behind nodes 1..8 */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[6%] right-[6%] top-[14px] h-px bg-[var(--gold)]/35"
            />
            <div className="relative grid grid-cols-8 gap-0.5">
              {content.part1.steps.map((s, idx) => {
                const isAct = activeStepNum === s.n;
                const rawLabel = STAGE_SHORT_LABELS[idx] ?? "";
                const labelLines =
                  rawLabel === "Handle Objection"
                    ? ["Handle", "Obj."]
                    : rawLabel === "Next Step"
                      ? ["Next", "Step"]
                      : [rawLabel];
                return (
                  <button
                    key={s.n}
                    type="button"
                    onClick={() => onSelectNode(`step${s.n}`)}
                    className="flex min-h-[44px] flex-col items-center gap-1 py-0.5 text-center"
                  >
                    <span
                      className={`relative z-10 flex h-[26px] w-[26px] items-center justify-center rounded-full border font-mono-tech text-[10.5px] font-semibold transition-all ${
                        isAct
                          ? "border-[var(--gold-bright)] bg-[var(--gold)] text-[#141008] shadow-[0_0_12px_rgba(213,166,90,0.45)]"
                          : "border-[var(--line-strong)] bg-[var(--panel)] text-[var(--fg-secondary)]"
                      }`}
                    >
                      {s.n}
                    </span>
                    <span
                      className={`text-[8.5px] leading-[1.08] ${
                        isAct ? "font-semibold text-[var(--fg)]" : "text-[var(--muted)]"
                      }`}
                    >
                      {labelLines.map((ln, li) => (
                        <span key={li} className="block">
                          {ln}
                        </span>
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Central Interactive Radial Visualization */}
        <section
          aria-label="Part 6: 33 Real Cold Calls Radial Map"
          className="relative mt-2 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--line)] bg-[var(--bg-2)]/70 p-2"
        >
          <svg
            viewBox="-175 -175 350 350"
            onPointerDown={onRadialPointerDown}
            onPointerMove={onRadialPointerMove}
            onPointerUp={onRadialPointerUp}
            onPointerCancel={onRadialPointerUp}
            className={`mx-auto block w-full max-w-[350px] ${radCam.zoom > 1.02 ? "touch-none" : "touch-pan-y"}`}
            role="group"
            aria-label="Interactive radial map of 33 real cold calls"
          >
            <g
              transform={`scale(${radCam.zoom}) translate(${-radCam.x}, ${-radCam.y})`}
              style={{
                transition:
                  reducedMotion || isDraggingRadial
                    ? "none"
                    : "transform 360ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              {/* Outer slow technical orbit */}
              <circle
                cx={0}
                cy={0}
                r={136}
                fill="none"
                stroke="var(--gold)"
                strokeOpacity={0.22}
                strokeWidth={0.8}
              />
              <g className={reducedMotion ? "" : "orbit-spin"} pointerEvents="none">
                <circle
                  cx={0}
                  cy={0}
                  r={136}
                  fill="none"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.45}
                  strokeWidth={1.4}
                  strokeDasharray="36 210"
                />
              </g>

              {/* Main ring & inner guide */}
              <circle
                cx={0}
                cy={0}
                r={118}
                fill="none"
                stroke="var(--gold)"
                strokeOpacity={0.45}
                strokeWidth={1.1}
              />
              <circle
                cx={0}
                cy={0}
                r={84}
                fill="none"
                stroke="var(--gold)"
                strokeOpacity={0.18}
                strokeWidth={0.8}
              />

              {/* Inner Chords */}
              <g pointerEvents="none">
                {innerChords.map((ch) => {
                  const isLinked =
                    selectedCallNum !== null &&
                    (ch.a === selectedCallNum || ch.b === selectedCallNum);
                  const opacity =
                    selectedCallNum !== null
                      ? isLinked
                        ? 0.7
                        : 0.05
                      : viewMode === "connections"
                        ? 0.38
                        : 0.14;
                  return (
                    <path
                      key={ch.key}
                      d={ch.d}
                      fill="none"
                      stroke={isLinked ? "var(--gold-bright)" : "var(--gold)"}
                      strokeOpacity={opacity}
                      strokeWidth={isLinked ? 1.2 : 0.65}
                    />
                  );
                })}
              </g>

              {/* Active Hub-to-Call Curve */}
              {activeCallGeo && (
                <path
                  key={`mob-arc-${activeCallGeo.num}`}
                  d={`M 0 0 Q ${hubArcControlPoint(activeCallGeo.angle, 72).x} ${hubArcControlPoint(activeCallGeo.angle, 72).y} ${polarToWorld(activeCallGeo.angle, 118).x} ${polarToWorld(activeCallGeo.angle, 118).y}`}
                  fill="none"
                  pathLength={100}
                  className="conn-draw"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.95}
                  strokeWidth={1.8}
                  pointerEvents="none"
                />
              )}

              {/* 33 Call Markers & Radial Bars */}
              {CALL_GEOMETRIES.map((cg) => {
                const pOut = polarToWorld(cg.angle, 114);
                const pIn = polarToWorld(cg.angle, 114 - Math.min(26, cg.barReach * 0.48));
                const pRing = polarToWorld(cg.angle, 118);
                const pLbl = polarToWorld(cg.angle, 151);
                const isSel = selectedCallNum === cg.num;
                const call = content.part6.calls[cg.num - 1];
                return (
                  <g
                    key={cg.num}
                    role="button"
                    tabIndex={0}
                    aria-label={`Open Call ${cg.num}: ${call?.title ?? cg.code}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!radPointers.current.moved) selectRadial(`call${cg.num}`);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.stopPropagation();
                        selectRadial(`call${cg.num}`);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <line
                      x1={pIn.x}
                      y1={pIn.y}
                      x2={pLbl.x}
                      y2={pLbl.y}
                      stroke="transparent"
                      strokeWidth={22}
                      strokeLinecap="round"
                    />
                    <circle cx={pLbl.x} cy={pLbl.y} r={14} fill="transparent" />
                    <line
                      x1={pOut.x}
                      y1={pOut.y}
                      x2={pIn.x}
                      y2={pIn.y}
                      stroke={isSel ? "var(--gold-bright)" : "var(--gold)"}
                      strokeOpacity={isSel ? 1 : 0.62}
                      strokeWidth={isSel ? 2.2 : 1.4}
                      strokeLinecap="round"
                    />
                    <circle
                      cx={pRing.x}
                      cy={pRing.y}
                      r={isSel ? 4.2 : 2.1}
                      fill={isSel ? "var(--gold-bright)" : "var(--panel)"}
                      stroke="var(--gold)"
                      strokeWidth={1}
                    />
                    {isSel && (
                      <circle
                        cx={pLbl.x}
                        cy={pLbl.y}
                        r={12.5}
                        fill="var(--gold-soft)"
                        stroke="var(--gold-bright)"
                        strokeWidth={1.3}
                      />
                    )}
                    <text
                      x={pLbl.x}
                      y={pLbl.y + 3}
                      textAnchor="middle"
                      className="font-mono-tech"
                      fontSize={isSel ? 9 : 8.2}
                      fontWeight={isSel ? 700 : 500}
                      fill={isSel ? "var(--gold-bright)" : "var(--fg)"}
                    >
                      {cg.code}
                    </text>
                  </g>
                );
              })}

              {/* Center Hub */}
              <g
                role="button"
                tabIndex={0}
                aria-label="Browse all 33 Real Cold Calls"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!radPointers.current.moved) selectRadial("callInfo");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    selectRadial("callInfo");
                  }
                }}
                className="cursor-pointer"
              >
                <circle
                  cx={0}
                  cy={0}
                  r={60}
                  fill="none"
                  className={reducedMotion ? "" : "ambient-breath"}
                  stroke="var(--gold)"
                  strokeOpacity={0.2}
                  strokeWidth={0.9}
                />
                <circle
                  cx={0}
                  cy={0}
                  r={54}
                  fill="var(--panel-elev)"
                  stroke="var(--line-strong)"
                  strokeWidth={1.3}
                />
                <g
                  transform="translate(-8, -38)"
                  stroke="var(--gold-bright)"
                  strokeWidth="1.4"
                  fill="none"
                  strokeLinecap="round"
                >
                  <path d="M4.5 2.5h2.2l1 3.2-1.4 1.3a7.5 7.5 0 0 0 3.2 3.2l1.3-1.4 3.2 1v2.2a1.4 1.4 0 0 1-1.6 1.4A10 10 0 0 1 3.1 4.1a1.4 1.4 0 0 1 1.4-1.6z" />
                </g>
                <text
                  x={0}
                  y={-12}
                  textAnchor="middle"
                  className="font-serif"
                  fontSize={10.5}
                  fill="var(--gold)"
                >
                  Part 6
                </text>
                <text
                  x={0}
                  y={5}
                  textAnchor="middle"
                  className="font-serif"
                  fontSize={15}
                  fontWeight={600}
                  fill="var(--fg)"
                >
                  33 Real Calls
                </text>
                <text
                  x={0}
                  y={21}
                  textAnchor="middle"
                  className="font-serif"
                  fontSize={10.5}
                  fontStyle="italic"
                  fill="var(--fg-secondary)"
                >
                  1,208 Lines
                </text>
              </g>
            </g>
          </svg>

          {/* Compact Zoom Controls Overlay */}
          <div className="mt-1 flex items-center justify-between px-1">
            <button
              type="button"
              onClick={() => onSelectNode("callInfo")}
              className="min-h-[36px] rounded-full border border-[var(--line)] bg-[var(--panel)] px-3 text-[11px] font-medium text-[var(--gold-bright)]"
            >
              All 33 Calls Directory →
            </button>
            <div className="flex items-center overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--panel)]">
              <button
                type="button"
                aria-label="Zoom out radial map"
                onClick={() =>
                  setRadCam((c) => {
                    const z = clamp(c.zoom * 0.82, RADIAL_ZOOM_RANGE.min, RADIAL_ZOOM_RANGE.max);
                    // At/below fit, recenter — but keep the computed zoom
                    // (never force it back up to 1).
                    return z <= 1.02 ? { x: 0, y: 0, zoom: z } : { ...c, zoom: z };
                  })
                }
                className="flex h-8 w-8 items-center justify-center text-[15px] text-[var(--fg-secondary)]"
              >
                −
              </button>
              <button
                type="button"
                aria-label="Reset radial zoom"
                onClick={() => setRadCam({ x: 0, y: 0, zoom: 1 })}
                className="h-8 border-x border-[var(--line)] px-2 font-mono-tech text-[10.5px] text-[var(--fg)]"
              >
                {Math.round(radCam.zoom * 100)}%
              </button>
              <button
                type="button"
                aria-label="Zoom in radial map"
                onClick={() =>
                  setRadCam((c) => ({
                    ...c,
                    zoom: clamp(c.zoom * 1.22, RADIAL_ZOOM_RANGE.min, RADIAL_ZOOM_RANGE.max),
                  }))
                }
                className="flex h-8 w-8 items-center justify-center text-[15px] text-[var(--fg-secondary)]"
              >
                +
              </button>
            </div>
          </div>
        </section>

        {/* Surrounding 6 Content Region Cards (2-column grid matching reference) */}
        <section
          ref={regionsSectionRef}
          aria-label="Playbook Content Regions"
          className="mt-3.5 grid grid-cols-2 gap-2.5"
        >
          {cardParts.map((item) => {
            const isAct = activePart === item.part || (viewMode === "drills" && item.part === 7);
            return (
              <button
                key={item.part}
                type="button"
                onClick={() => onSelectNode(item.nodeId)}
                className={`flex min-h-[78px] flex-col justify-between rounded-[var(--radius-card)] border p-3 text-left shadow-[var(--shadow-panel)] transition active:scale-[0.98] ${
                  isAct
                    ? "border-[var(--border-selected)] bg-[var(--panel-elev)]"
                    : "border-[var(--line-neutral-strong)] bg-[var(--panel)]/60 backdrop-blur-md hover:border-[var(--gold)]"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--bg)]/70 text-[var(--gold)]">
                    <PartIcon part={item.part} size={14} />
                  </span>
                  <span className="font-mono-tech text-[10px] font-semibold text-[var(--gold)]">
                    PART {item.part}
                  </span>
                </div>
                <div className="mt-2">
                  <p className="font-serif text-[14.5px] font-semibold leading-tight text-[var(--fg)]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 truncate text-[10.5px] text-[var(--fg-secondary)]">
                    {item.sub}
                  </p>
                </div>
              </button>
            );
          })}
        </section>

        {/* Focused Section Sub-list when a specific part (1-7) is selected from Drawer */}
        {activePart !== null && activePart !== 6 && activePart !== 8 && (
          <section className="mt-4 rounded-[var(--radius-md)] border border-[var(--line-strong)] bg-[var(--panel)]/85 p-3.5">
            <div className="flex items-center justify-between">
              <p className="font-mono-tech text-[10.5px] font-semibold tracking-[0.14em] text-[var(--gold)]">
                {SECTION_LAYOUTS[activePart]?.title.toUpperCase()}
              </p>
              <button
                type="button"
                onClick={onSelectOverview}
                className="text-[11px] font-medium text-[var(--fg-secondary)] underline"
              >
                Show all
              </button>
            </div>
            <div className="mt-2.5 grid gap-2">
              {activePart === 1 &&
                content.part1.steps.map((s) => (
                  <button
                    key={s.n}
                    type="button"
                    onClick={() => onSelectNode(`step${s.n}`)}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-[var(--line)] bg-[var(--bg)]/55 px-3 py-2 text-left text-[13px]"
                  >
                    <span className="font-mono-tech text-[11px] font-semibold text-[var(--gold)]">
                      {s.n}
                    </span>
                    <span className="truncate">{s.do}</span>
                  </button>
                ))}
              {activePart === 2 &&
                content.part2.principles.map((p) => (
                  <button
                    key={p.n}
                    type="button"
                    onClick={() => onSelectNode(`principle${p.n}`)}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-[var(--line)] bg-[var(--bg)]/55 px-3 py-2 text-left text-[13px]"
                  >
                    <span className="font-mono-tech text-[11px] font-semibold text-[var(--gold)]">
                      {p.n}
                    </span>
                    <span className="truncate">{p.title}</span>
                  </button>
                ))}
              {activePart === 3 &&
                content.part3.recipes.map((r) => (
                  <button
                    key={r.code}
                    type="button"
                    onClick={() => onSelectNode(`recipe${r.code}`)}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-[var(--line)] bg-[var(--bg)]/55 px-3 py-2 text-left text-[13px]"
                  >
                    <span className="font-mono-tech text-[11px] font-semibold text-[var(--gold)]">
                      {r.code}
                    </span>
                    <span className="truncate">{r.title}</span>
                  </button>
                ))}
              {activePart === 4 &&
                content.part4.categories.map((c, idx) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => onSelectNode(`cat${idx + 1}`)}
                    className="flex min-h-[44px] items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--bg)]/55 px-3 py-2 text-left text-[13px]"
                  >
                    <span>{c.name}</span>
                    <span className="font-mono-tech text-[11px] text-[var(--gold)]">
                      {c.phrases.length}
                    </span>
                  </button>
                ))}
              {activePart === 5 &&
                content.part5.pairs.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onSelectNode(`pair${idx + 1}`)}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-[var(--line)] bg-[var(--bg)]/55 px-3 py-2 text-left text-[13px]"
                  >
                    <span className="font-mono-tech text-[11px] font-semibold text-[var(--gold)]">
                      #{idx + 1}
                    </span>
                    <span className="truncate">{p.do}</span>
                  </button>
                ))}
              {activePart === 7 &&
                content.part7.drills.map((d) => (
                  <button
                    key={d.code}
                    type="button"
                    onClick={() => onSelectNode(`drill${d.code}`)}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-[var(--line)] bg-[var(--bg)]/55 px-3 py-2 text-left text-[13px]"
                  >
                    <span className="font-mono-tech text-[11px] font-semibold text-[var(--gold)]">
                      {d.code}
                    </span>
                    <span className="truncate">{d.title}</span>
                  </button>
                ))}
            </div>
          </section>
        )}
      </main>

      {/* MOBILE NAVIGATION DRAWER */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Playbook navigation drawer"
        >
          <div
            className="backdrop-enter fixed inset-0 bg-black/75 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="drawer-enter relative z-10 flex h-full w-[min(300px,84vw)] flex-col border-r border-[var(--line-strong)] bg-[var(--bg-2)] shadow-2xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation drawer"
              className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--panel)] text-[20px] text-[var(--fg)]"
            >
              ×
            </button>
            <div className="min-h-0 flex-1 overflow-hidden">
              <SidebarContent
                activePart={activePart}
                viewMode={viewMode}
                onSelectOverview={() => {
                  onSelectOverview();
                  setDrawerOpen(false);
                }}
                onSelectPart={(p) => {
                  onSelectPart(p);
                  const targetId =
                    p === 1
                      ? "info1"
                      : p === 6
                        ? "callInfo"
                        : p === 7
                          ? "drillA"
                          : p === 8
                            ? "part8"
                            : `part${p}`;
                  onSelectNode(targetId);
                  setDrawerOpen(false);
                }}
              />
            </div>
            <div className="flex shrink-0 items-center justify-center border-t border-[var(--line)] bg-[var(--panel)] px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenHelp();
                }}
                className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 text-[12px] text-[var(--fg-secondary)]"
              >
                <HelpIcon size={14} />
                <span>Help</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* LAYER 3: Swipeable Multi-Snap Contextual Bottom Sheet */}
      {selectedNode && (
        <div
          className="backdrop-enter fixed inset-0 z-50 flex items-end bg-black/70 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClosePanel();
          }}
        >
          <div
            style={{
              transform: `translateY(${Math.max(0, sheetDragY)}px)`,
              transition: isDraggingSheet
                ? "none"
                : reducedMotion
                  ? "none"
                  : "height 420ms cubic-bezier(0.2, 0.9, 0.25, 1), transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
            className={`relative flex w-full flex-col overflow-hidden rounded-t-[var(--radius-panel)] border-t border-[var(--line-neutral-strong)] bg-[var(--panel)] pb-[env(safe-area-inset-bottom)] shadow-[0_-18px_48px_rgba(0,0,0,0.65)] ${sheetHeightClass}`}
          >
            {/* Swipe Handle Bar */}
            <div
              onTouchStart={onSheetTouchStart}
              onTouchMove={onSheetTouchMove}
              onTouchEnd={onSheetTouchEnd}
              className="flex shrink-0 items-center justify-between border-b border-[var(--line)]/50 bg-[var(--panel-elev)]/80 px-4 py-1.5"
            >
              <span className="w-10 font-mono-tech text-[10px] text-[var(--muted)]">
                {sheetSnap === "peek" ? "PEEK" : sheetSnap === "full" ? "FULL" : "READ"}
              </span>
              <button
                type="button"
                onClick={toggleSheetSnap}
                aria-label={`Bottom sheet size: ${sheetSnap}. Tap to resize`}
                className="flex h-7 w-24 items-center justify-center"
              >
                <span className="h-1.5 w-11 rounded-full bg-[var(--gold)]/55" />
              </button>
              <button
                type="button"
                onClick={toggleSheetSnap}
                aria-label={sheetSnap === "full" ? "Collapse sheet" : "Expand sheet"}
                className="flex h-7 w-10 items-center justify-end text-[11px] font-medium text-[var(--gold)]"
              >
                {sheetSnap === "full" ? "Half" : "Full"}
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-hidden">
              <ContextPanel
                node={selectedNode}
                cycle={cycle}
                cycleIndex={cycleIndex}
                onClose={onClosePanel}
                onPrev={onPrev}
                onNext={onNext}
                onOpenNode={onSelectNode}
                onOpenCall={(n) => onSelectNode(`call${n}`)}
                variant="mobile"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
