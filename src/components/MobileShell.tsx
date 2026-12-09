"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { SECTION_LAYOUTS, type ViewMode } from "@/lib/geometry";
import type { CameraState } from "@/lib/camera";
import type { MapNode } from "@/lib/model";
import KnowledgeCanvas from "./KnowledgeCanvas";
import ContextPanel from "./ContextPanel";
import { SidebarContent } from "./Sidebar";
import {
  ConnectionsIcon,
  FitViewIcon,
  HelpIcon,
  PartIcon,
  SearchIcon,
} from "./PlaybookIcons";

/**
 * Phone shell (<md): the SAME interactive canvas as desktop (shared camera
 * owned by the page, portrait rearrangement via KnowledgeCanvas layoutMode),
 * presented in the three connected states of the reference flow:
 *
 *   A. Map overview — fixed header + summary pill, the radial map, and the
 *      reference bottom dock (Fit / Connections / Drills / − % +).
 *   B. Focused region — tapping a part node flies the camera to it
 *      (spatial continuity preserved); a contextual action bar offers
 *      "Open <part>" and "Show connections". The sheet does NOT open yet.
 *   C. Detail sheet — "Open" rises a bottom sheet over the canvas with
 *      drag-to-snap behaviour; its content scrolls internally and never
 *      pans the map underneath.
 *
 * Menu opens a full-height navigation sheet; search opens the shared
 * search overlay. No desktop sidebar is ever pinned on phones.
 */

export interface MobileShellProps {
  activePart: number | null;
  selectedNode: MapNode | null;
  cycle: MapNode[];
  cycleIndex: number;
  viewMode: ViewMode;
  camera: CameraState;
  fitZoom: number;
  reducedMotion: boolean;
  onSelectOverview: () => void;
  /** Breadcrumb/title Back: restore the exact pre-flight camera pose. */
  onBackToMap: () => void;
  /** Drawer/search part navigation on mobile: focus the region (State B). */
  onNavigatePart: (part: number) => void;
  onSelectNode: (id: string) => void;
  onOpenFocusedPart: () => void;
  onToggleConnections: () => void;
  onDrills: () => void;
  onZoomBy: (factor: number) => void;
  onCameraChange: (next: CameraState) => void;
  onWheelZoom: (intent: import("@/lib/camera").WheelZoomIntent) => void;
  onViewportResize: (w: number, h: number) => void;
  onResetFit: () => void;
  onClosePanel: () => void;
  onPrev: () => void;
  onNext: () => void;
  onOpenSearch: () => void;
  onOpenHelp: () => void;
}

type SheetSnap = "peek" | "expanded" | "full";

export default function MobileShell({
  activePart,
  selectedNode,
  cycle,
  cycleIndex,
  viewMode,
  camera,
  fitZoom,
  reducedMotion,
  onSelectOverview,
  onBackToMap,
  onNavigatePart,
  onSelectNode,
  onOpenFocusedPart,
  onToggleConnections,
  onDrills,
  onZoomBy,
  onCameraChange,
  onWheelZoom,
  onViewportResize,
  onResetFit,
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
  const [hintDismissed, setHintDismissed] = useState(false);
  const sheetDragRef = useRef<{ startY: number; id: number } | null>(null);

  const sheetOpen = selectedNode !== null;
  const focusedPart = activePart;
  const connectionsOn = viewMode === "connections";
  const zoomPct = Math.round((camera.zoom / Math.max(fitZoom, 0.0001)) * 100);

  // Fresh sheets start at the expanded snap for each newly opened node.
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

  // --- Bottom-sheet drag (handle zone only; content scroll stays internal) —
  const onSheetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    sheetDragRef.current = { startY: e.clientY, id: e.pointerId };
    setIsDraggingSheet(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };
  const onSheetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = sheetDragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    const dy = e.clientY - drag.startY;
    setSheetDragY(Math.max(-220, Math.min(340, dy)));
  };
  const endSheetDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = sheetDragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    const dy = e.clientY - drag.startY;
    sheetDragRef.current = null;
    setIsDraggingSheet(false);
    if (dy < -60) {
      setSheetSnap((prev) => (prev === "peek" ? "expanded" : "full"));
    } else if (dy > 60) {
      if (sheetSnap === "full") setSheetSnap("expanded");
      else if (sheetSnap === "expanded") setSheetSnap("peek");
      else onClosePanel();
    }
    setSheetDragY(0);
  };

  const expandSheet = useCallback(() => {
    setSheetSnap((prev) => (prev === "peek" ? "expanded" : prev === "expanded" ? "full" : "peek"));
  }, []);

  const sheetHeight =
    sheetSnap === "full" ? "97%" : sheetSnap === "expanded" ? "80%" : "148px";

  const focusedLayout = focusedPart ? SECTION_LAYOUTS[focusedPart] : null;

  // Compact dock sizing: three flex-1 nav buttons (Connections wider for
  // its label) + the fixed zoom group; fits a 360px phone with labels intact.
  const toolbarBtn =
    "flex min-h-[48px] min-w-0 flex-1 flex-col items-center justify-center gap-1 overflow-hidden rounded-xl px-1 text-[9.5px] font-medium leading-none transition active:scale-95";
  const toolbarLabel = "max-w-full truncate min-[300px]:whitespace-nowrap";

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[var(--bg)] text-[var(--fg)] md:hidden">
      {/* ===== Fixed top navigation (title stays while the map moves) ===== */}
      <header className="shrink-0 border-b border-[var(--line)]/60 bg-[var(--bg-2)]/95 px-3 pb-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open playbook navigation"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[var(--fg)] transition active:scale-95"
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>

          <button
            type="button"
            onClick={onBackToMap}
            className="min-w-0 text-center"
            aria-label="Cold Calling Playbook — back to map overview"
          >
            <span className="block font-serif text-[13px] font-semibold uppercase tracking-[0.06em] leading-[1.08] text-[var(--fg)]">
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
        </div>

        {/* Summary pill — always present, directly under the title bar */}
        <div className="mt-1.5 flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--panel)]/85 px-3.5 py-0.5 font-mono-tech text-[9.5px] font-medium tracking-[0.18em] text-[var(--fg-secondary)]">
            <span>8 PARTS</span>
            <span className="text-[var(--gold)]">•</span>
            <span>33 CALLS</span>
            <span className="text-[var(--gold)]">•</span>
            <span>8 DRILLS</span>
          </div>
        </div>

        {/* Focused-region breadcrumb (State B/C) */}
        {focusedPart !== null && (
          <div className="mt-1.5 flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToMap}
              className="flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--panel)] px-3 text-[11.5px] font-medium text-[var(--fg)] transition active:scale-95"
            >
              <span aria-hidden="true">‹</span> Back to Map
            </button>
            <p className="font-mono-tech text-[11px] tracking-[0.14em] text-[var(--fg-secondary)]">
              MAP <span className="text-[var(--muted)]">/</span>{" "}
              <span className="font-semibold text-[var(--gold-bright)]">PART {focusedPart}</span>
            </p>
          </div>
        )}
      </header>

      {/* ===== Canvas (shared camera + same world as desktop) ===== */}
      <main
        className="relative min-h-0 flex-1"
        onPointerDownCapture={() => {
          if (!hintDismissed) setHintDismissed(true);
        }}
      >
        <KnowledgeCanvas
          activePart={activePart}
          selectedId={selectedNode?.id ?? null}
          viewMode={viewMode}
          camera={camera}
          fitZoom={fitZoom}
          reducedMotion={reducedMotion}
          onCameraChange={onCameraChange}
          onWheelZoom={onWheelZoom}
          onViewportResize={onViewportResize}
          onSelectNode={onSelectNode}
          onResetFit={onResetFit}
          layoutMode="portrait"
        />

        {/* First-run gesture hint (overview only) */}
        {!hintDismissed && focusedPart === null && !sheetOpen && (
          <p className="pointer-events-none absolute inset-x-0 bottom-3 z-10 text-center font-serif text-[13px] italic text-[var(--gold)]/90">
            Pinch to zoom · Drag to explore · Tap a part
          </p>
        )}

        {/* ===== State C: detail bottom sheet (rises over the canvas) ===== */}
        {sheetOpen && selectedNode && (
          <div className="absolute inset-0 z-40 flex items-end">
            {sheetSnap !== "peek" && (
              <button
                type="button"
                aria-label="Collapse detail sheet"
                onClick={() => setSheetSnap("peek")}
                className="backdrop-enter absolute inset-0 bg-black/55 backdrop-blur-[2px]"
              />
            )}
            <section
              role="dialog"
              aria-modal="true"
              aria-label={`${focusedLayout ? `Part ${focusedPart} ` : ""}detail sheet`}
              style={{
                height: sheetHeight,
                transform: sheetDragY > 0 ? `translateY(${sheetDragY}px)` : undefined,
                transition: isDraggingSheet
                  ? "none"
                  : reducedMotion
                    ? "none"
                    : "height 320ms cubic-bezier(0.25, 0.1, 0.25, 1), transform 260ms cubic-bezier(0.25, 0.1, 0.25, 1)",
              }}
              className={`sheet-rise relative flex w-full flex-col overflow-hidden rounded-t-[26px] border-t border-[var(--line-neutral-strong)] bg-[var(--panel)] pb-[env(safe-area-inset-bottom)] shadow-[0_-18px_48px_rgba(0,0,0,0.65)] ${sheetSnap === "peek" ? "pointer-events-auto" : ""}`}
            >
              {/* Drag handle — the only sheet-drag surface, so list scrolls
                  inside the panel can never pan the map underneath */}
              <div
                onPointerDown={onSheetPointerDown}
                onPointerMove={onSheetPointerMove}
                onPointerUp={endSheetDrag}
                onPointerCancel={endSheetDrag}
                className="flex shrink-0 cursor-grab touch-none items-center justify-center border-b border-[var(--line)]/50 bg-[var(--panel-elev)]/80 px-4 py-2 active:cursor-grabbing"
              >
                <button
                  type="button"
                  onClick={expandSheet}
                  aria-label={`Detail sheet size: ${sheetSnap}. Tap to resize`}
                  className="flex h-6 w-24 items-center justify-center"
                >
                  <span className="h-1.5 w-11 rounded-full bg-[var(--gold)]/60" />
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
            </section>
          </div>
        )}
      </main>

      {/* ===== Bottom dock: State B contextual actions OR State A toolbar ===== */}
      {!sheetOpen && focusedPart !== null && focusedLayout ? (
        // Contextual actions only — the part is already named once in the
        // header breadcrumb (MAP / PART n); no duplicated title block here.
        <div className="shrink-0 px-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2">
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onOpenFocusedPart}
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl border border-[var(--gold-primary)] bg-[var(--gold-primary)] px-3 text-[14px] font-bold text-[#1a1408] transition active:scale-[0.98]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 6c-1.8-1.4-3.9-2-8-2v13.5c4.1 0 6.2.6 8 2 1.8-1.4 3.9-2 8-2V4c-4.1 0-6.2.6-8 2z" />
                <path d="M12 6v13.5" />
              </svg>
              Open {focusedLayout.shortTitle}
            </button>
            <button
              type="button"
              onClick={onToggleConnections}
              aria-pressed={connectionsOn}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border px-3 text-[13px] font-semibold transition active:scale-[0.98] ${
                connectionsOn
                  ? "border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold-bright)]"
                  : "border-[var(--line-strong)] bg-[var(--panel)] text-[var(--fg)]"
              }`}
            >
              <ConnectionsIcon size={18} />
              {connectionsOn ? "Hide connections" : "Show connections"}
            </button>
          </div>
        </div>
      ) : (
        !sheetOpen && (
          <div className="shrink-0 px-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2">
            <div
              role="toolbar"
              aria-label="Map controls"
              className="flex items-stretch gap-1 rounded-[var(--radius-lg)] border border-[var(--line)] bg-[var(--panel-glass)] px-1.5 py-1 shadow-[var(--shadow-panel)] backdrop-blur-md"
            >
              {/* Reference dock (panel 1): Fit · Connections · Drills · zoom.
                  No Region button — tapping a node already focuses it. */}
              <button type="button" onClick={onResetFit} className={`${toolbarBtn} text-[var(--fg-secondary)]`} aria-label="Fit complete map">
                <FitViewIcon size={18} />
                <span className={toolbarLabel}>Fit</span>
              </button>
              <button
                type="button"
                onClick={onToggleConnections}
                aria-pressed={connectionsOn}
                className={`${toolbarBtn} flex-[1.35] ${connectionsOn ? "bg-[var(--gold-soft)] text-[var(--gold-bright)]" : "text-[var(--fg-secondary)]"}`}
                aria-label="Toggle connection lines"
              >
                <ConnectionsIcon size={18} />
                <span className={toolbarLabel}>Connections</span>
              </button>
              <button
                type="button"
                onClick={onDrills}
                className={`${toolbarBtn} ${viewMode === "drills" ? "bg-[var(--gold-soft)] text-[var(--gold-bright)]" : "text-[var(--fg-secondary)]"}`}
                aria-label="Focus Rejection Drills section"
              >
                <span className="flex h-[18px] items-center text-[var(--gold)]">
                  <PartIcon part={7} size={18} />
                </span>
                <span className={toolbarLabel}>Drills</span>
              </button>
              <div className="mx-0.5 my-1.5 w-px shrink-0 bg-[var(--line)]" aria-hidden="true" />
              <div className="flex shrink-0 items-center" role="group" aria-label="Zoom controls">
                <button
                  type="button"
                  onClick={() => onZoomBy(0.8)}
                  aria-label="Zoom out"
                  className="flex h-12 w-8 items-center justify-center rounded-xl text-[18px] text-[var(--fg-secondary)] transition active:scale-95"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={onResetFit}
                  aria-label={`Current zoom ${zoomPct} percent. Tap to fit map`}
                  className="min-w-[42px] rounded-lg px-0.5 py-2 text-center font-mono-tech text-[11px] font-semibold text-[var(--fg)]"
                >
                  {zoomPct}%
                </button>
                <button
                  type="button"
                  onClick={() => onZoomBy(1.25)}
                  aria-label="Zoom in"
                  className="flex h-12 w-8 items-center justify-center rounded-xl text-[18px] text-[var(--fg-secondary)] transition active:scale-95"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        )
      )}

      {/* ===== Full-height navigation sheet (menu) ===== */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Playbook navigation"
        >
          <div
            className="backdrop-enter fixed inset-0 bg-black/75 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="drawer-enter relative z-10 flex h-full w-[min(320px,88vw)] flex-col border-r border-[var(--line-strong)] bg-[var(--bg-2)] shadow-2xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-3 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--panel)] text-[20px] text-[var(--fg)]"
            >
              ×
            </button>
            <div className="min-h-0 flex-1 overflow-hidden pt-[env(safe-area-inset-top)]">
              <SidebarContent
                activePart={activePart}
                viewMode={viewMode}
                onSelectOverview={() => {
                  onSelectOverview();
                  setDrawerOpen(false);
                }}
                onSelectPart={(p) => {
                  onNavigatePart(p);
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
                className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 text-[12px] text-[var(--fg-secondary)]"
              >
                <HelpIcon size={14} />
                <span>Help</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
