"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cycleList, type MapNode } from "@/lib/model";
import {
  computeFitCamera,
  portraitPartFocusCamera,
  SECTION_LAYOUTS,
  CALL_GEO_BY_NUM,
  type MapLayoutMode,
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

/** Portrait phones (<768px, near-square or taller) get the rearranged radial
 *  composition; everything else keeps the wide desktop/tablet composition.
 *  One camera model serves both — only the arrangement changes. */
function detectLayoutMode(): MapLayoutMode {
  if (typeof window === "undefined") return "wide";
  const w = window.innerWidth;
  const h = window.innerHeight;
  return w < 768 && h > w * 0.92 ? "portrait" : "wide";
}

/** Fly-to camera for a part region in the given composition mode. */
function partFocusTarget(
  part: number,
  w: number,
  h: number,
  mode: MapLayoutMode,
): CameraState {
  const fit = computeFitCamera(w, h, mode);
  if (mode === "portrait") {
    // Frame the node's full focus span (node + its compact cluster, or the
    // Part 1 sequence) — the node itself stays at its world position.
    return portraitPartFocusCamera(part, w, h, fit.zoom);
  }
  const layout = SECTION_LAYOUTS[part];
  return {
    x: layout.focusCenter.x,
    y: layout.focusCenter.y,
    zoom: focusZoom(fit.zoom, layout.focusZoomMultiplier),
  };
}

/** Default node opened for a part (sidebar / search / "Open" actions). */
function defaultNodeForPart(part: number, current: string | null): string {
  if (part === 1) return "info1";
  if (part === 6)
    return current?.startsWith("call") && current !== "callInfo" ? current : "callInfo";
  if (part === 7) return current?.startsWith("drill") ? current : "drillA";
  if (part === 8) return "part8";
  return `part${part}`;
}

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
  const [layoutMode, setLayoutMode] = useState<MapLayoutMode>("wide");
  const layoutModeRef = useRef<MapLayoutMode>("wide");
  const isMobileRef = useRef(false);
  const activePartRef = useRef<number | null>(null);
  const lastPartTapRef = useRef<{ id: string; t: number } | null>(null);
  // Camera to restore when leaving a focused region / sheet for the
  // overview: captured when a focus flight starts from the overview, so
  // Back returns to the exact previous pose — not a reset to fit.
  const prevCameraRef = useRef<CameraState | null>(null);
  // Device-back handling on mobile: one history entry backs the
  // focused-region/sheet stack; popstate unwinds sheet → focus → overview.
  const historyPushRef = useRef(false);
  const expectPopRef = useRef(false);
  const wasMobileActiveRef = useRef(false);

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

  // Capture the overview pose the first time a flight leaves it, so Back
  // to Map (and device back) can restore that exact camera. Part-to-part
  // flights never overwrite it.
  const rememberOverviewCamera = useCallback(() => {
    if (
      activePartRef.current === null &&
      selectedIdRef.current === null &&
      prevCameraRef.current === null
    ) {
      prevCameraRef.current = { ...camRef.current };
    }
  }, []);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    activePartRef.current = activePart;
  }, [activePart]);

  const animRafRef = useRef<number | null>(null);
  const initializedRef = useRef(false);
  const mountAtRef = useRef(0);
  const [canvasReady, setCanvasReady] = useState(false);

  // Sync mobile breakpoint & reduced-motion preference on mount
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);

    const mobMq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mobMq.matches);
    isMobileRef.current = mobMq.matches;
    const onMobChange = (e: MediaQueryListEvent) => {
      setIsMobile(e.matches);
      isMobileRef.current = e.matches;
    };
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
      const mode = detectLayoutMode();
      const modeChanged = mode !== layoutModeRef.current;
      if (modeChanged) {
        layoutModeRef.current = mode;
        setLayoutMode(mode);
      }
      const fit = computeFitCamera(w, h, mode);
      setFitZoom(fit.zoom);

      if (!initializedRef.current) {
        initializedRef.current = true;
        mountAtRef.current = performance.now();
        updateCamera(fit);
        // Reveal only once the fitted camera is applied — before that the
        // canvas would show the guessed initial zoom and then visibly
        // grow/jump to fit size.
        setCanvasReady(true);
        return;
      }

      // Orientation / breakpoint change: the composition itself swapped, so
      // refit for the new arrangement (or refocus the open selection's part
      // in the new arrangement) instead of keeping a stale camera.
      if (modeChanged) {
        cancelCamAnim();
        cancelGlide();
        const sel = selectedIdRef.current;
        const node = sel ? GRAPH.nodeMap.get(sel) : null;
        if (node) {
          setActivePart(node.part);
          updateCamera(partFocusTarget(node.part, w, h, mode));
        } else {
          userMovedRef.current = false;
          updateCamera(fit);
        }
        return;
      }

      // Re-fit only while the camera is untouched: once the user has panned
      // or zoomed by hand, resizes (incl. the xl panel opening) must never
      // yank their position away. The pane-centre invariant (camera.x/y is
      // the world point at pane centre) keeps the focal point stable.
      if (!userMovedRef.current && (viewMode === "fit" || viewMode === "connections")) {
        // During the first-entrance reveal, settle size measurements
        // instantly — an animated refit then reads as a sudden size jump.
        if (performance.now() - mountAtRef.current < 1500) {
          updateCamera(fit);
        } else {
          animateCameraTo(fit, 320);
        }
      }
    },
    [animateCameraTo, cancelCamAnim, cancelGlide, updateCamera, viewMode],
  );

  // Consume the mobile history entry pushed for the focus/sheet stack
  // (programmatic close: the resulting popstate is expected and ignored).
  const consumeMobileHistory = useCallback(() => {
    if (isMobileRef.current && historyPushRef.current) {
      historyPushRef.current = false;
      expectPopRef.current = true;
      window.history.back();
    }
  }, []);

  // One Fit semantics everywhere (TopBar, sidebar, toolbar, "0" key,
  // dblclick reset, zoom-% reset): restore the overview and clear context.
  const goFitView = useCallback(() => {
    prevCameraRef.current = null;
    consumeMobileHistory();
    const fit = computeFitCamera(
      viewportRef.current.w,
      viewportRef.current.h,
      layoutModeRef.current,
    );
    setFitZoom(fit.zoom);
    panelOpenTokenRef.current += 1;
      setPanelClosing(false);
    selectedIdRef.current = null;
    setActivePart(null);
    setSelectedId(null);
    setViewMode("fit");
    userMovedRef.current = false;
    animateCameraTo(fit, MOTION.duration.cameraNavMs);
  }, [animateCameraTo, consumeMobileHistory]);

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
      rememberOverviewCamera();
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
    [animateCameraTo, cancelGlide, reducedMotion, rememberOverviewCamera, updateCamera],
  );

  const focusPartRegion = useCallback(
    (part: number, openId?: string) => {
      const layout = SECTION_LAYOUTS[part];
      if (!layout) return;
      const { w, h } = viewportRef.current;
      const mode = layoutModeRef.current;
      setFitZoom(computeFitCamera(w, h, mode).zoom);
      const target = partFocusTarget(part, w, h, mode);
      const view: ViewMode = part === 7 ? "drills" : "region";
      if (openId) {
        flyToNode(openId, target, MOTION.duration.cameraFocusMs, view);
      } else {
        rememberOverviewCamera();
        setActivePart(part);
        setViewMode(view);
        userMovedRef.current = false;
        if (!cameraNear(camRef.current, target)) {
          animateCameraTo(target, MOTION.duration.cameraRegionMs);
        }
      }
    },
    [animateCameraTo, flyToNode, rememberOverviewCamera],
  );

  // Back from a focused region / open sheet (breadcrumb, title tap):
  // restore the exact camera pose captured when the flight started, and
  // clear the focus/sheet state. Falls back to Fit when no pose was saved
  // (e.g. focus entered via a path that never left the overview pose).
  const goBackToMap = useCallback(() => {
    const prev = prevCameraRef.current;
    if (!prev) {
      goFitView();
      return;
    }
    prevCameraRef.current = null;
    consumeMobileHistory();
    panelOpenTokenRef.current += 1;
    setPanelClosing(false);
    selectedIdRef.current = null;
    setSelectedId(null);
    setActivePart(null);
    setViewMode("fit");
    lastPartTapRef.current = null;
    userMovedRef.current = true;
    if (!cameraNear(camRef.current, prev)) {
      animateCameraTo(prev, MOTION.duration.cameraNavMs);
    } else {
      updateCamera(prev);
    }
  }, [animateCameraTo, consumeMobileHistory, goFitView, updateCamera]);

  const handleSelectOverview = useCallback(() => {
    goFitView();
  }, [goFitView]);

  const handleSelectPartFromNav = useCallback(
    (part: number) => {
      focusPartRegion(part, defaultNodeForPart(part, selectedId));
    },
    [focusPartRegion, selectedId],
  );

  // Mobile State B → C: "Open <part>" raises the detail sheet for the
  // focused part. The camera is already there — opening must not re-zoom.
  const openFocusedPart = useCallback(() => {
    const part = activePartRef.current;
    if (part === null) return;
    const id =
      part === 7 ? "part7" : defaultNodeForPart(part, selectedIdRef.current);
    panelOpenTokenRef.current += 1;
    setPanelClosing(false);
    selectedIdRef.current = id;
    setSelectedId(id);
  }, []);

  // Mobile connections toggle: on → full representative/highlighted arcs;
  // off → back to the focused region (or overview).
  const toggleConnections = useCallback(() => {
    setViewMode((prev) => {
      if (prev === "connections") {
        const p = activePartRef.current;
        return p === 7 ? "drills" : p !== null ? "region" : "fit";
      }
      return "connections";
    });
  }, []);

  // Mobile Drills button: focus the Rejection Drills region (State B).
  const focusDrillsRegion = useCallback(() => {
    selectedIdRef.current = null;
    setSelectedId(null);
    setPanelClosing(false);
    lastPartTapRef.current = null;
    focusPartRegion(7);
  }, [focusPartRegion]);

  // Mobile drawer/search part navigation: focus the region, don't open.
  const handleNavigatePartMobile = useCallback(
    (part: number) => {
      selectedIdRef.current = null;
      setSelectedId(null);
      setPanelClosing(false);
      lastPartTapRef.current = null;
      focusPartRegion(part);
    },
    [focusPartRegion],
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

      // Phone two-phase selection (States A→B→C): tapping a PART node only
      // focuses its region (smooth flight, contextual actions appear); the
      // detail sheet opens on "Open" — or on a second tap of the already
      // focused part (double-tap shortcut). Sub-node taps (steps,
      // principles, recipes, categories, pairs, drills, calls) open the
      // sheet directly, as on desktop. Desktop/tablet behaviour unchanged.
      if (isMobileRef.current) {
        const isPartLevel =
          node.kind === "part" || node.kind === "part8" || id === "info1" || id === "callInfo";
        if (isPartLevel) {
          const now = performance.now();
          const last = lastPartTapRef.current;
          if (
            last &&
            last.id === id &&
            now - last.t < 450 &&
            activePartRef.current === node.part &&
            !selectedIdRef.current
          ) {
            lastPartTapRef.current = null;
            panelOpenTokenRef.current += 1;
            setPanelClosing(false);
            selectedIdRef.current = id;
            setSelectedId(id);
            return;
          }
          lastPartTapRef.current = { id, t: now };
          selectedIdRef.current = null;
          setSelectedId(null);
          setPanelClosing(false);
          focusPartRegion(node.part);
          return;
        }
      }

      const callNum =
        id.startsWith("call") && id !== "callInfo" ? Number(id.replace("call", "")) : null;
      const geo = callNum ? CALL_GEO_BY_NUM.get(callNum) : undefined;
      if (geo) {
        const mode = layoutModeRef.current;
        const { w: paneW, h: paneH } = viewportRef.current;
        const fit = computeFitCamera(paneW, paneH, mode);
        setFitZoom(fit.zoom);
        const zoom = focusZoom(
          fit.zoom,
          mode === "portrait" ? 2.6 : SECTION_LAYOUTS[6].focusZoomMultiplier,
        );
        // Portrait phones: lift the call into the strip left visible above
        // the detail sheet. Desktop/tablet: shift clear of the side panel.
        const overlayShift =
          mode === "portrait"
            ? 0
            : window.innerWidth >= 1280
              ? 0
              : Math.min(390, Math.max(0, paneW - 24)) / 2 / zoom;
        const yShift = mode === "portrait" ? (paneH * 0.3) / zoom : 0;
        flyToNode(
          id,
          { x: geo.ringPoint.x + overlayShift, y: geo.ringPoint.y + yShift, zoom },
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
    // Desktop: fade the panel out (opacity only — no width animation, which
    // forced per-frame canvas relayout) before unmount. Mobile sheet
    // and reduced-motion close instantly.
    if (isMobile || reducedMotion) {
      // Closing the sheet returns to the focused region (State B); consume
      // the pushed history entry unless the region itself is also leaving.
      if (isMobileRef.current && historyPushRef.current && activePartRef.current === null) {
        consumeMobileHistory();
      }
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
  }, [isMobile, reducedMotion, consumeMobileHistory]);

  // Mobile history stack: entering focus/sheet pushes ONE entry (on the
  // inactive→active transition only, so programmatic closes don't re-push).
  // Device back then unwinds: sheet → focused region → (next back leaves).
  useEffect(() => {
    const active = isMobile && (selectedId !== null || activePart !== null);
    if (active && !wasMobileActiveRef.current && !historyPushRef.current) {
      historyPushRef.current = true;
      window.history.pushState({ playbookMobile: true }, "");
    }
    wasMobileActiveRef.current = active;
  }, [isMobile, selectedId, activePart]);

  useEffect(() => {
    const onPop = () => {
      if (expectPopRef.current) {
        expectPopRef.current = false;
        return;
      }
      if (!historyPushRef.current) return;
      historyPushRef.current = false;
      wasMobileActiveRef.current = false;
      if (selectedIdRef.current) {
        // Sheet was open: dismiss it, stay in the focused region.
        selectedIdRef.current = null;
        setSelectedId(null);
        setPanelClosing(false);
        wasMobileActiveRef.current = activePartRef.current !== null;
      } else if (activePartRef.current !== null) {
        // Focused region: restore the exact camera pose from before the
        // flight (falling back to the home fit when none was captured).
        const prev = prevCameraRef.current;
        prevCameraRef.current = null;
        setActivePart(null);
        setViewMode("fit");
        cancelCamAnim();
        cancelGlide();
        if (prev) {
          userMovedRef.current = true;
          animateCameraTo(prev, MOTION.duration.cameraNavMs);
        } else {
          userMovedRef.current = false;
          const fit = computeFitCamera(
            viewportRef.current.w,
            viewportRef.current.h,
            layoutModeRef.current,
          );
          setFitZoom(fit.zoom);
          animateCameraTo(fit, MOTION.duration.cameraNavMs);
        }
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [animateCameraTo, cancelCamAnim, cancelGlide]);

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
            <main
              className="relative min-w-0 flex-1 transition-opacity duration-300"
              style={{ opacity: canvasReady ? 1 : 0 }}
            >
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
                layoutMode={layoutMode}
              />
            </main>

            {/* Zone C: Desktop Side Contextual Panel (inline flex on xl+, floating right drawer on md..xl) */}
            {!isMobile && selectedNode && (
              <aside
                aria-label="Contextual detail panel"
                style={{
                  opacity: panelClosing ? 0 : 1,
                  transition: panelClosing ? "opacity 200ms ease" : "none",
                }}
                className={`absolute bottom-3 right-3 top-3 z-30 w-[min(480px,calc(100%-24px))] xl:static xl:z-20 xl:w-[var(--panel-w)] xl:shrink-0 xl:overflow-hidden xl:p-3 xl:pl-0 xl:shadow-[var(--shadow-panel)]`}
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
      {isMobile && (
        <MobileShell
          activePart={activePart}
          selectedNode={selectedNode}
          cycle={cycle}
          cycleIndex={cycleIndex}
          viewMode={viewMode}
          camera={camera}
          fitZoom={fitZoom}
          reducedMotion={reducedMotion}
          onSelectOverview={handleSelectOverview}
          onBackToMap={goBackToMap}
          onNavigatePart={handleNavigatePartMobile}
          onSelectNode={handleSelectNode}
          onOpenFocusedPart={openFocusedPart}
          onToggleConnections={toggleConnections}
          onDrills={focusDrillsRegion}
          onZoomBy={zoomBy}
          onCameraChange={handleManualCamera}
          onWheelZoom={handleWheelZoom}
          onViewportResize={handleViewportResize}
          onResetFit={() => goFitView()}
          onClosePanel={closePanel}
          onPrev={() => stepCycle(-1)}
          onNext={() => stepCycle(1)}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenHelp={() => setHelpOpen(true)}
        />
      )}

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
