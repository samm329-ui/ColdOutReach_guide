"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cycleList, type MapNode } from "@/lib/model";
import {
  computeFitCamera,
  SECTION_LAYOUTS,
  CALL_GEO_BY_NUM,
  type ViewMode,
} from "@/lib/geometry";
import {
  cameraNear,
  clampNum,
  dampFactor,
  focusZoom,
  interpolateCamera,
  zoomAtPoint,
  zoomRange,
  type CameraState,
  type WheelZoomIntent,
} from "@/lib/camera";
import { easeInOutSmoother, MOTION } from "@/lib/motion";
import { GRAPH } from "@/lib/relationships";
import Sidebar from "@/components/Sidebar";
import TopBar from "@/components/TopBar";
import KnowledgeCanvas from "@/components/KnowledgeCanvas";
import ContextPanel from "@/components/ContextPanel";
import SearchModal from "@/components/SearchModal";
import HelpModal from "@/components/HelpModal";
import MobileShell from "@/components/MobileShell";

export default function Home() {
  const [viewMode, setViewMode] = useState<ViewMode>("fit");
  const [activePart, setActivePart] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [tabletNavOpen, setTabletNavOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const viewportRef = useRef({ w: 1100, h: 760 });
  const [fitZoom, setFitZoom] = useState(0.75);
  const [camera, setCamera] = useState<CameraState>({ x: 0, y: -82, zoom: 0.75 });
  const camRef = useRef(camera);
  const selectedIdRef = useRef<string | null>(null);
  const userMovedRef = useRef(false);
  const panelOpenTokenRef = useRef(0);

  const [panelClosing, setPanelClosing] = useState(false);

  // Synchronous ref+state camera update: gesture handlers and the tween
  // always read the latest interpolated pose, never a commit behind.
  const updateCamera = useCallback((next: CameraState) => {
    camRef.current = next;
    setCamera(next);
  }, []);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const animRafRef = useRef<number | null>(null);
  const initializedRef = useRef(false);

  // Sync mobile breakpoint & reduced-motion preference on mount
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);

    const mobMq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mobMq.matches);
    const onMobChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mobMq.addEventListener("change", onMobChange);

    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      mq.removeEventListener("change", onChange);
      mobMq.removeEventListener("change", onMobChange);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const cancelCamAnim = useCallback(() => {
    if (animRafRef.current !== null) {
      cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }
  }, []);

  // Glide loop for wheel/button zoom: critically-damped exponential
  // approach to a retargetable goal. Interruptions always retarget from
  // the current pose — no easing restarts, no steps, continuous motion.
  const glideTargetRef = useRef<CameraState | null>(null);
  const glideRafRef = useRef<number | null>(null);
  const cancelGlide = useCallback(() => {
    if (glideRafRef.current !== null) {
      cancelAnimationFrame(glideRafRef.current);
      glideRafRef.current = null;
    }
    glideTargetRef.current = null;
  }, []);
  const startGlide = useCallback(() => {
    if (glideRafRef.current !== null) return;
    let last = performance.now();
    const tick = (now: number) => {
      const target = glideTargetRef.current;
      if (!target) {
        glideRafRef.current = null;
        return;
      }
      const dt = now - last;
      last = now;
      const cur = camRef.current;
      if (cameraNear(cur, target)) {
        updateCamera(target);
        glideTargetRef.current = null;
        glideRafRef.current = null;
        return;
      }
      updateCamera(interpolateCamera(cur, target, dampFactor(dt)));
      glideRafRef.current = requestAnimationFrame(tick);
    };
    glideRafRef.current = requestAnimationFrame(tick);
  }, [updateCamera]);

  const animateCameraTo = useCallback(
    (target: CameraState, durationMs: number = MOTION.duration.cameraNavMs) => {
      cancelCamAnim();
      cancelGlide();
      if (reducedMotion || durationMs <= 0) {
        updateCamera(target);
        return;
      }
      const from = { ...camRef.current };
      const start = performance.now();
      const tick = (now: number) => {
        const t = clampNum((now - start) / durationMs, 0, 1);
        const e = easeInOutSmoother(t);
        updateCamera(interpolateCamera(from, target, e));
        if (t < 1) {
          animRafRef.current = requestAnimationFrame(tick);
        } else {
          animRafRef.current = null;
        }
      };
      animRafRef.current = requestAnimationFrame(tick);
    },
    [cancelCamAnim, cancelGlide, reducedMotion, updateCamera],
  );

  useEffect(
    () => () => {
      cancelCamAnim();
      cancelGlide();
    },
    [cancelCamAnim, cancelGlide],
  );

  const handleViewportResize = useCallback(
    (w: number, h: number) => {
      viewportRef.current = { w, h };
      const fit = computeFitCamera(w, h);
      setFitZoom(fit.zoom);

      if (!initializedRef.current) {
        initializedRef.current = true;
        updateCamera(fit);
        return;
      }

      // Re-fit only while the camera is untouched: once the user has panned
      // or zoomed by hand, resizes (incl. the xl panel opening) must never
      // yank their position away. The pane-centre invariant (camera.x/y is
      // the world point at pane centre) keeps the focal point stable.
      if (!userMovedRef.current && (viewMode === "fit" || viewMode === "connections")) {
        animateCameraTo(fit, 320);
      }
    },
    [animateCameraTo, updateCamera, viewMode],
  );

  // One Fit semantics everywhere (TopBar, sidebar, toolbar, "0" key,
  // dblclick reset, zoom-% reset): restore the overview and clear context.
  const goFitView = useCallback(() => {
    const fit = computeFitCamera(viewportRef.current.w, viewportRef.current.h);
    setFitZoom(fit.zoom);
    panelOpenTokenRef.current += 1;
      setPanelClosing(false);
    selectedIdRef.current = null;
    setActivePart(null);
    setSelectedId(null);
    setViewMode("fit");
    userMovedRef.current = false;
    animateCameraTo(fit, MOTION.duration.cameraNavMs);
  }, [animateCameraTo]);

  // Single flight path for every selection entry point (canvas click,
  // panel links, search, arrows, sidebar): set selection and fly the
  // camera to the target. The panel reveals immediately and grows
  // concurrently with the flight (width-animated at xl) — sequential
  // reveal read as a discrete jump on first open. Newest interaction
  // always wins: the tween restarts from the current interpolated pose.
  const flyToNode = useCallback(
    (id: string, target: CameraState, durationMs: number, mode: ViewMode) => {
      const node = GRAPH.nodeMap.get(id);
      if (!node) return;
      panelOpenTokenRef.current += 1;
      setPanelClosing(false);
      setSelectedId(id);
      selectedIdRef.current = id;
      setActivePart(node.part);
      setViewMode(mode);
      userMovedRef.current = false;
      if (reducedMotion || cameraNear(camRef.current, target)) {
        cancelGlide();
        updateCamera(target);
        return;
      }
      animateCameraTo(target, durationMs);
    },
    [animateCameraTo, cancelGlide, reducedMotion, updateCamera],
  );

  const focusPartRegion = useCallback(
    (part: number, openId?: string) => {
      const layout = SECTION_LAYOUTS[part];
      const fit = computeFitCamera(viewportRef.current.w, viewportRef.current.h);
      setFitZoom(fit.zoom);
      if (!layout) return;
      const target: CameraState = {
        x: layout.focusCenter.x,
        y: layout.focusCenter.y,
        zoom: focusZoom(fit.zoom, layout.focusZoomMultiplier),
      };
      const mode: ViewMode = part === 7 ? "drills" : "region";
      if (openId) {
        flyToNode(openId, target, MOTION.duration.cameraFocusMs, mode);
      } else {
        setActivePart(part);
        setViewMode(mode);
        userMovedRef.current = false;
        if (!cameraNear(camRef.current, target)) {
          animateCameraTo(target, MOTION.duration.cameraRegionMs);
        }
      }
    },
    [animateCameraTo, flyToNode],
  );

  const handleSelectOverview = useCallback(() => {
    goFitView();
  }, [goFitView]);

  const handleSelectPartFromNav = useCallback(
    (part: number) => {
      const defaultNodeId =
        part === 1
          ? "info1"
          : part === 6
            ? selectedId?.startsWith("call")
              ? selectedId
              : "callInfo"
            : part === 7
              ? selectedId?.startsWith("drill")
                ? selectedId
                : "drillA"
              : part === 8
                ? "part8"
                : `part${part}`;
      focusPartRegion(part, defaultNodeId);
    },
    [focusPartRegion, selectedId],
  );

  // The one selection router. Every entry point — canvas nodes, panel
  // links/chips, search results, arrow cycling, sidebar — lands here, so
  // a given node always produces the same selection + camera behaviour:
  // call nodes fly to their exact ring position (shifted clear of the
  // floating panel below xl), everything else flies to its part region.
  const handleSelectNode = useCallback(
    (id: string) => {
      const node = GRAPH.nodeMap.get(id);
      if (!node) return;
      const callNum =
        id.startsWith("call") && id !== "callInfo" ? Number(id.replace("call", "")) : null;
      const geo = callNum ? CALL_GEO_BY_NUM.get(callNum) : undefined;
      if (geo) {
        const fit = computeFitCamera(viewportRef.current.w, viewportRef.current.h);
        setFitZoom(fit.zoom);
        const zoom = focusZoom(fit.zoom, SECTION_LAYOUTS[6].focusZoomMultiplier);
        const paneW = viewportRef.current.w;
        const overlayShift =
          window.innerWidth >= 1280 ? 0 : Math.min(390, Math.max(0, paneW - 24)) / 2 / zoom;
        flyToNode(
          id,
          { x: geo.ringPoint.x + overlayShift, y: geo.ringPoint.y, zoom },
          MOTION.duration.cameraFocusMs,
          "region",
        );
        return;
      }
      focusPartRegion(node.part, id);
    },
    [flyToNode, focusPartRegion],
  );

  const handleSelectFromSearch = useCallback(
    (id: string) => {
      handleSelectNode(id);
    },
    [handleSelectNode],
  );

  const handleManualCamera = useCallback(
    (next: CameraState) => {
      cancelCamAnim();
      cancelGlide();
      userMovedRef.current = true;
      // Manual takeover wins over a pending flight: reveal any pending
      // panel now instead of leaving it to appear mid-gesture.
      panelOpenTokenRef.current += 1;
          updateCamera(next);
    },
    [cancelCamAnim, cancelGlide, updateCamera],
  );

  // Wheel zoom (KnowledgeCanvas sends raw intents; this handler owns the
  // accumulation target so bursts compose correctly): glide continuously
  // toward the latest target instead of stepping per event.
  const handleWheelZoom = useCallback(
    (intent: WheelZoomIntent) => {
      cancelCamAnim();
      userMovedRef.current = true;
      panelOpenTokenRef.current += 1;
          const base = glideTargetRef.current ?? camRef.current;
      glideTargetRef.current = zoomAtPoint(
        base,
        intent.anchor,
        intent.size,
        intent.factor,
        zoomRange(fitZoom),
      );
      startGlide();
    },
    [cancelCamAnim, fitZoom, startGlide],
  );

  // Buttons/keyboard zoom about the current viewport centre (spec §4.5)
  // through the same glide: holding "+" retargets smoothly with no
  // easing restarts and no steps.
  const zoomBy = useCallback(
    (factor: number) => {
      cancelCamAnim();
      const base = glideTargetRef.current ?? camRef.current;
      const { min, max } = zoomRange(fitZoom);
      glideTargetRef.current = {
        x: base.x,
        y: base.y,
        zoom: clampNum(base.zoom * factor, min, max),
      };
      startGlide();
    },
    [cancelCamAnim, fitZoom, startGlide],
  );

  const selectedNode: MapNode | null = selectedId
    ? GRAPH.nodeMap.get(selectedId) ?? null
    : null;

  const cycle = useMemo(
    () => (selectedNode ? cycleList(GRAPH.nodes, selectedNode.part) : []),
    [selectedNode],
  );
  const cycleIndex = selectedNode
    ? cycle.findIndex((n) => n.id === selectedNode.id)
    : -1;

  const stepCycle = useCallback(
    (dir: 1 | -1) => {
      if (cycleIndex < 0 || cycle.length < 2) return;
      const next = cycle[(cycleIndex + dir + cycle.length) % cycle.length];
      handleSelectNode(next.id);
    },
    [cycle, cycleIndex, handleSelectNode],
  );

  const closePanel = useCallback(() => {
    panelOpenTokenRef.current += 1;
    const token = panelOpenTokenRef.current;
    // Desktop xl: shrink-animate the inline panel width before unmount so
    // the canvas pane widens continuously instead of jumping. Mobile sheet
    // and reduced-motion close instantly.
    if (isMobile || reducedMotion) {
      selectedIdRef.current = null;
      setSelectedId(null);
      return;
    }
    setPanelClosing(true);
    window.setTimeout(() => {
      if (panelOpenTokenRef.current === token) {
        setPanelClosing(false);
        selectedIdRef.current = null;
        setSelectedId(null);
      }
    }, MOTION.duration.cardExitMs);
  }, [isMobile, reducedMotion]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }
      if (e.key === "Escape") {
        if (searchOpen) {
          setSearchOpen(false);
          return;
        }
        if (helpOpen) {
          setHelpOpen(false);
          return;
        }
        if (tabletNavOpen) {
          setTabletNavOpen(false);
          return;
        }
        if (selectedId) {
          closePanel();
          return;
        }
      }

      if (searchOpen || helpOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (selectedId) {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          stepCycle(-1);
          return;
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          stepCycle(1);
          return;
        }
      }

      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        zoomBy(1.25);
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        zoomBy(0.8);
      } else if (e.key === "0") {
        e.preventDefault();
        goFitView();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closePanel, goFitView, helpOpen, searchOpen, selectedId, stepCycle, tabletNavOpen, zoomBy]);

  return (
    <div
      data-theme="dark"
      className={`h-dvh w-full overflow-hidden bg-[var(--bg)] text-[var(--fg)] ${tabHidden ? "tab-hidden" : ""}`}
    >
      {/* ================= DESKTOP & TABLET THREE-ZONE SHELL (md+) ================= */}
      <div className="hidden h-full w-full md:flex">
        {/* Zone A: Left Navigation Sidebar */}
        <Sidebar
          activePart={activePart}
          viewMode={viewMode}
          onSelectOverview={handleSelectOverview}
          onSelectPart={handleSelectPartFromNav}
          tabletOpen={tabletNavOpen}
          onCloseTablet={() => setTabletNavOpen(false)}
        />

        {/* Right Main Column (TopBar + Center Canvas/Panel) */}
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            onFitView={handleSelectOverview}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenHelp={() => setHelpOpen(true)}
            onToggleTabletNav={() => setTabletNavOpen(true)}
          />

          {/* Center Workspace: Visualization Canvas + Contextual Right Panel */}
          <div className="relative flex min-h-0 flex-1">
            <main className="relative min-w-0 flex-1">
              <KnowledgeCanvas
                activePart={activePart}
                selectedId={selectedId}
                viewMode={viewMode}
                camera={camera}
                fitZoom={fitZoom}
                reducedMotion={reducedMotion}
                onCameraChange={handleManualCamera}
                onWheelZoom={handleWheelZoom}
                onViewportResize={handleViewportResize}
                onSelectNode={handleSelectNode}
                onResetFit={() => goFitView()}
              />
            </main>

            {/* Zone C: Desktop Side Contextual Panel (inline flex on xl+, floating right drawer on md..xl) */}
            {!isMobile && selectedNode && (
              <aside
                aria-label="Contextual detail panel"
                className={`absolute bottom-3 right-3 top-3 z-30 w-[min(480px,calc(100%-24px))] xl:static xl:z-20 xl:w-[var(--panel-w)] xl:shrink-0 xl:overflow-hidden xl:p-3 xl:pl-0 xl:shadow-[var(--shadow-panel)] ${panelClosing ? "panel-shrink" : "panel-grow"}`}
              >
                <div className="h-full w-full xl:w-[var(--panel-w)]">
                  <ContextPanel
                    node={selectedNode}
                    cycle={cycle}
                    cycleIndex={cycleIndex}
                    onClose={closePanel}
                    onPrev={() => stepCycle(-1)}
                    onNext={() => stepCycle(1)}
                    onOpenNode={handleSelectNode}
                    onOpenCall={(n) => handleSelectNode(`call${n}`)}
                    variant="desktop"
                  />
                </div>
              </aside>
            )}
          </div>

        </div>
      </div>

      {/* ================= MOBILE PURPOSE-BUILT SHELL (< md) ================= */}
      <MobileShell
        activePart={activePart}
        selectedNode={isMobile ? selectedNode : null}
        cycle={cycle}
        cycleIndex={cycleIndex}
        viewMode={viewMode}
        reducedMotion={reducedMotion}
        onSelectOverview={handleSelectOverview}
        onSelectPart={(p) => {
          setActivePart(p);
          setSelectedId(null);
        }}
        onSelectNode={handleSelectNode}
        onClosePanel={closePanel}
        onPrev={() => stepCycle(-1)}
        onNext={() => stepCycle(1)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenHelp={() => setHelpOpen(true)}
      />

      {/* ================= MODALS ================= */}
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectResult={handleSelectFromSearch}
      />

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
