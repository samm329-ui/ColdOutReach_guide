"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { content, cycleList, unescapeText } from "@/lib/model";
import { GRAPH } from "@/lib/relationships";
import {
  activeTabForRoute,
  defaultContinueEntry,
  kindLabelForNode,
  labelForNode,
  readBookmarks,
  readLastContinue,
  readProgressMap,
  routeForNodeId,
  showBottomNavForRoute,
  writeBookmarks,
  writeLastContinue,
  writeProgress,
  type ContinueEntry,
  type MobileRoute,
  type TopTab,
} from "@/lib/mobile-navigation";
import ContextPanel from "../ContextPanel";
import { HelpIcon } from "../PlaybookIcons";
import MobileHeader, { type MobileHeaderVariant } from "./MobileHeader";
import MobileBottomNav from "./MobileBottomNav";
import MobileHome from "./MobileHome";
import PartsExplorer from "./PartsExplorer";
import { PrincipleList, PrincipleReader } from "./PrincipleScreens";
import CallsLibrary from "./CallsLibrary";
import CallTranscript from "./CallTranscript";
import RejectionDrills from "./RejectionDrills";
import ReferenceLibrary from "./ReferenceLibrary";
import {
  MobileAnatomyView,
  MobileDosDontsView,
  MobileObjectionsView,
  MobilePhraseBankView,
} from "./PartViews";

export interface MobileNavSignal {
  id: string;
  nonce: number;
}

interface MobileAppProps {
  onOpenSearch: () => void;
  onOpenHelp: () => void;
  navSignal?: MobileNavSignal | null;
}

export default function MobileApp({ onOpenSearch, onOpenHelp, navSignal }: MobileAppProps) {
  const [route, setRoute] = useState<MobileRoute>({ name: "home" });
  const routeRef = useRef<MobileRoute>({ name: "home" });
  const stackRef = useRef<MobileRoute[]>([]);
  // Mirror of stackRef.length for render (refs can't be read during render).
  const [stackDepth, setStackDepth] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [callMenuOpen, setCallMenuOpen] = useState(false);
  const [activePrinciple, setActivePrinciple] = useState(1);
  const [continueEntry, setContinueEntry] = useState<ContinueEntry>(defaultContinueEntry);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const lastNonceRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const expectPopRef = useRef(false);

  // Hydrate saved state after mount (avoids SSR mismatch & initial blank flash).
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      const saved = readLastContinue();
      if (saved) setContinueEntry(saved);
      setBookmarks(readBookmarks());
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const navigate = useCallback((next: MobileRoute) => {
    routeRef.current = next;
    setRoute(next);
    setCallMenuOpen(false);
  }, []);

  const push = useCallback(
    (next: MobileRoute) => {
      stackRef.current.push(routeRef.current);
      setStackDepth(stackRef.current.length);
      if (typeof window !== "undefined") {
        try {
          window.history.pushState({ playbookMobileRoute: next.name }, "");
        } catch {
          /* ignore history errors */
        }
      }
      navigate(next);
    },
    [navigate],
  );

  const replace = useCallback((next: MobileRoute) => navigate(next), [navigate]);

  const goBack = useCallback(() => {
    const prev = stackRef.current.pop();
    setStackDepth(stackRef.current.length);
    if (prev) {
      if (typeof window !== "undefined" && window.history.state?.playbookMobileRoute) {
        expectPopRef.current = true;
        window.history.back();
      }
      navigate(prev);
      return;
    }
    navigate({ name: "home" });
  }, [navigate]);

  // Browser back button unwinds mobile route stack cleanly
  useEffect(() => {
    const onPop = () => {
      if (expectPopRef.current) {
        expectPopRef.current = false;
        return;
      }
      if (stackRef.current.length > 0) {
        const prev = stackRef.current.pop()!;
        setStackDepth(stackRef.current.length);
        navigate(prev);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [navigate]);

  const goTop = useCallback(
    (tab: TopTab) => {
      setMenuOpen(false);
      stackRef.current = [];
      setStackDepth(0);
      if (tab === "home") navigate({ name: "home" });
      else if (tab === "parts") navigate({ name: "parts" });
      else if (tab === "practice") navigate({ name: "drills" });
      else navigate({ name: "calls" });
    },
    [navigate],
  );

  const recordVisit = useCallback((id: string, progress: number) => {
    const node = GRAPH.nodeMap.get(id);
    if (!node) return;
    writeProgress(id, progress);
    const map = readProgressMap();
    const effective = Math.max(progress, map[id] ?? 0);
    const entry: ContinueEntry = {
      id,
      label: labelForNode(node),
      kindLabel: kindLabelForNode(node),
      progress: effective,
    };
    writeLastContinue(entry);
    setContinueEntry(entry);
  }, []);

  const openNodeId = useCallback(
    (id: string) => {
      const next = routeForNodeId(id);
      if (!next) return;
      if (next.name === "reader") {
        setActivePrinciple(next.n);
        recordVisit(`principle${next.n}`, Math.round((next.n / content.part2.principles.length) * 100));
      } else if (next.name === "call") {
        recordVisit(`call${next.num}`, 60);
      } else if (next.name === "drills" && next.code) {
        recordVisit(`drill${next.code}`, 50);
      } else if (id !== "part2" && id !== "callInfo" && id !== "part7") {
        recordVisit(id, 45);
      }
      push(next);
    },
    [push, recordVisit],
  );

  const openPart = useCallback(
    (part: number) => {
      if (part === 2) push({ name: "principles" });
      else if (part === 6) push({ name: "calls" });
      else if (part === 7) push({ name: "drills" });
      else if (part === 8) {
        recordVisit("part8", 50);
        push({ name: "reference" });
      } else if (part === 1) {
        recordVisit("info1", 40);
        push({ name: "anatomy" });
      } else if (part === 3) {
        recordVisit("part3", 40);
        push({ name: "objections" });
      } else if (part === 4) {
        recordVisit("part4", 40);
        push({ name: "phrases" });
      } else if (part === 5) {
        recordVisit("part5", 40);
        push({ name: "dosdonts" });
      } else openNodeId(`part${part}`);
    },
    [openNodeId, push, recordVisit],
  );

  const openPrinciple = useCallback(
    (n: number) => {
      setActivePrinciple(n);
      recordVisit(`principle${n}`, Math.max(35, Math.round((n / content.part2.principles.length) * 100)));
      push({ name: "reader", n });
    },
    [push, recordVisit],
  );

  const toggleBookmark = useCallback(
    (id: string) => {
      setBookmarks((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [id, ...prev];
        writeBookmarks(next);
        showToast(exists ? "Removed from bookmarks" : "Saved to bookmarks");
        return next;
      });
    },
    [showToast],
  );

  const shareNode = useCallback(
    async (title: string, text: string) => {
      try {
        if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
          await navigator.share({ title, text });
          return;
        }
      } catch {
        /* fallback to clipboard */
      }
      try {
        await navigator.clipboard.writeText(`${title}\n\n${text}`);
        showToast("Copied to clipboard");
      } catch {
        showToast("Share unavailable");
      }
    },
    [showToast],
  );

  useEffect(() => {
    if (!navSignal || navSignal.nonce === lastNonceRef.current) return;
    lastNonceRef.current = navSignal.nonce;
    openNodeId(navSignal.id);
  }, [navSignal, openNodeId]);

  const genericNodeId = useMemo(() => {
    if (route.name === "generic") return route.id;
    return null;
  }, [route]);

  const renderGeneric = (nodeId: string) => {
    const node = GRAPH.nodeMap.get(nodeId);
    if (!node) return null;
    const nodeCycle = cycleList(GRAPH.nodes, node.part);
    const idx = nodeCycle.findIndex((n) => n.id === node.id);
    return (
      <ContextPanel
        node={node}
        cycle={nodeCycle}
        cycleIndex={idx}
        onClose={goBack}
        onPrev={() => {
          if (idx < 0) return;
          const prev = nodeCycle[(idx - 1 + nodeCycle.length) % nodeCycle.length];
          replace({ name: "generic", id: prev.id });
          recordVisit(prev.id, 60);
        }}
        onNext={() => {
          if (idx < 0) return;
          const next = nodeCycle[(idx + 1) % nodeCycle.length];
          replace({ name: "generic", id: next.id });
          recordVisit(next.id, 60);
        }}
        onOpenNode={openNodeId}
        onOpenCall={(num) => openNodeId(`call${num}`)}
        variant="mobile"
      />
    );
  };

  const headerVariant: MobileHeaderVariant = useMemo(() => {
    if (route.name === "reader") {
      const id = `principle${route.n}`;
      const pr = content.part2.principles[route.n - 1];
      return {
        kind: "reader",
        bookmarked: bookmarks.includes(id),
        onToggleBookmark: () => toggleBookmark(id),
        onShare: () =>
          shareNode(
            `Principle ${String(route.n).padStart(2, "0")}: ${pr ? unescapeText(pr.title) : ""}`,
            pr ? unescapeText(pr.paras[0] ?? "") : "",
          ),
      };
    }
    if (route.name === "call") {
      return {
        kind: "call",
        callLabel: `C${String(route.num).padStart(2, "0")} · Real Cold Call`,
        onOverflow: () => setCallMenuOpen(true),
      };
    }
    // Tab roots show the menu; drills/calls only show "back" when they were
    // pushed from somewhere deeper (e.g. a Part card), not when reached via tab.
    if (
      route.name === "home" ||
      route.name === "parts" ||
      (route.name === "calls" && stackDepth === 0) ||
      (route.name === "drills" && !route.practicing && stackDepth === 0)
    ) {
      return { kind: "menu" };
    }
    return { kind: "back" };
  }, [bookmarks, route, shareNode, toggleBookmark, stackDepth]);

  const showNav = showBottomNavForRoute(route);
  const activeTab = activeTabForRoute(route);

  return (
    <div className="mobile-app relative flex h-full w-full flex-col overflow-hidden bg-[#080B10] text-[#F4F0E8] md:hidden">
      {/* Subtle atmospheric midnight-navy + warm gold ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(95% 48% at 50% 0%, rgba(22,32,52,0.55), transparent 68%), radial-gradient(70% 42% at 88% 18%, rgba(242,196,93,0.06), transparent 65%), radial-gradient(75% 45% at 15% 85%, rgba(16,24,40,0.45), transparent 70%)",
        }}
      />

      <MobileHeader
        variant={headerVariant}
        onMenu={() => setMenuOpen(true)}
        onBack={
          route.name === "drills" && route.practicing
            ? () => replace({ name: "drills", code: route.code, practicing: false })
            : goBack
        }
        onHome={() => goTop("home")}
        onSearch={onOpenSearch}
      />

      <main className="relative z-10 flex min-h-0 flex-1 flex-col">
        {route.name === "home" && (
          <MobileHome
            continueEntry={continueEntry}
            onExplore={() => push({ name: "parts" })}
            onObjections={() => openPart(3)}
            onContinue={(entry) => openNodeId(entry.id)}
          />
        )}

        {route.name === "parts" && <PartsExplorer onOpenPart={openPart} />}

        {route.name === "principles" && (
          <PrincipleList
            activeN={activePrinciple}
            onSelectPrinciple={(n) => setActivePrinciple(n)}
            onOpenPrinciple={openPrinciple}
          />
        )}

        {route.name === "reader" && (
          <PrincipleReader
            n={route.n}
            onPrev={() => {
              const v = Math.max(1, route.n - 1);
              setActivePrinciple(v);
              recordVisit(`principle${v}`, Math.max(40, Math.round((v / content.part2.principles.length) * 100)));
              replace({ name: "reader", n: v });
            }}
            onNext={() => {
              const v = Math.min(content.part2.principles.length, route.n + 1);
              setActivePrinciple(v);
              recordVisit(`principle${v}`, Math.max(50, Math.round((v / content.part2.principles.length) * 100)));
              replace({ name: "reader", n: v });
            }}
            onOpenCall={(num) => openNodeId(`call${num}`)}
            onTabInteract={() => recordVisit(`principle${route.n}`, 85)}
          />
        )}

        {route.name === "calls" && (
          <CallsLibrary
            bookmarks={bookmarks}
            onOpenCall={(num) => {
              recordVisit(`call${num}`, 60);
              push({ name: "call", num });
            }}
            onOpenReference={() => {
              recordVisit("part8", 50);
              push({ name: "reference" });
            }}
          />
        )}

        {route.name === "call" && (
          <CallTranscript
            key={`call-${route.num}`}
            num={route.num}
            onOpenNode={openNodeId}
            onSelectCall={(nextNum) => {
              recordVisit(`call${nextNum}`, 60);
              replace({ name: "call", num: nextNum });
            }}
          />
        )}

        {route.name === "drills" && (
          <RejectionDrills
            selectedCode={route.code}
            practicing={route.practicing}
            onSelectDrill={(code) => replace({ name: "drills", code, practicing: route.practicing })}
            onStartPractice={(code) => {
              recordVisit(`drill${code}`, 70);
              push({ name: "drills", code, practicing: true });
            }}
            onExitPractice={() => replace({ name: "drills", code: route.code, practicing: false })}
          />
        )}

        {route.name === "reference" && (
          <ReferenceLibrary
            onOpenStep={(step) => {
              recordVisit(`step${step}`, 60);
              push({ name: "anatomy", step });
            }}
          />
        )}

        {route.name === "anatomy" && (
          <MobileAnatomyView
            initialStep={route.step}
            onOpenReference={() => push({ name: "reference" })}
          />
        )}

        {route.name === "objections" && (
          <MobileObjectionsView
            initialCode={route.code}
            initialRefTable={route.refTable}
            onOpenCall={(num) => {
              recordVisit(`call${num}`, 60);
              push({ name: "call", num });
            }}
          />
        )}

        {route.name === "phrases" && (
          <MobilePhraseBankView
            initialCat={route.cat}
            onOpenCall={(num) => {
              recordVisit(`call${num}`, 60);
              push({ name: "call", num });
            }}
          />
        )}

        {route.name === "dosdonts" && <MobileDosDontsView initialPair={route.pair} />}

        {route.name === "generic" && genericNodeId && (
          <div className="min-h-0 flex-1">{renderGeneric(genericNodeId)}</div>
        )}
      </main>

      {showNav && <MobileBottomNav active={activeTab} onNavigate={goTop} />}

      {/* Call Overflow Sheet (Screen 06 ··· menu) */}
      {callMenuOpen && route.name === "call" && (() => {
        const call = content.part6.calls[route.num - 1];
        const callId = `call${route.num}`;
        const saved = bookmarks.includes(callId);
        return (
          <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label="Call options">
            <div
              className="backdrop-enter fixed inset-0 bg-black/75 backdrop-blur-[2px]"
              onClick={() => setCallMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="sheet-rise relative z-10 w-full rounded-t-[24px] border-t border-white/[0.14] bg-[#0D1119] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <p className="font-mono-tech text-[11px] font-semibold tracking-[0.16em] text-[#C6A65F]">
                C{String(route.num).padStart(2, "0")} OPTIONS
              </p>
              <div className="mt-3 grid gap-2">
                <button
                  type="button"
                  onClick={() => {
                    toggleBookmark(callId);
                    setCallMenuOpen(false);
                  }}
                  className="flex min-h-[48px] items-center justify-between rounded-xl border border-white/[0.11] bg-white/[0.04] px-4 text-[14.5px] font-medium text-[#F4F0E8]"
                >
                  <span>{saved ? "Remove Bookmark" : "Bookmark This Call"}</span>
                  <span className="text-[#FFD978]">{saved ? "★" : "☆"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCallMenuOpen(false);
                    if (call) shareNode(`C${String(call.num).padStart(2, "0")} · ${unescapeText(call.title)}`, unescapeText(call.useItWhen));
                  }}
                  className="flex min-h-[48px] items-center justify-between rounded-xl border border-white/[0.11] bg-white/[0.04] px-4 text-[14.5px] font-medium text-[#F4F0E8]"
                >
                  <span>Share Call Summary</span>
                  <span className="text-[#B9BAC0]">↗</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCallMenuOpen(false);
                    onOpenSearch();
                  }}
                  className="flex min-h-[48px] items-center justify-between rounded-xl border border-white/[0.11] bg-white/[0.04] px-4 text-[14.5px] font-medium text-[#F4F0E8]"
                >
                  <span>Search Playbook</span>
                  <span className="text-[#B9BAC0]">⌕</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Subtle status toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[rgba(230,183,88,0.45)] bg-[#141A23]/95 px-4 py-2 text-[12.5px] font-medium text-[#FFD978] shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md"
        >
          {toast}
        </div>
      )}

      {/* Navigation Drawer (menu icon on browsing screens) */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Menu">
          <div
            className="backdrop-enter fixed inset-0 bg-black/75 backdrop-blur-[3px]"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="drawer-enter relative z-10 flex h-full w-[min(300px,85vw)] flex-col border-r border-white/[0.12] bg-[#0D1119]">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 pb-3 pt-[max(1rem,env(safe-area-inset-top))]">
              <p className="font-serif text-[14px] font-semibold uppercase leading-tight tracking-[0.1em] text-[#F4F0E8]">
                Cold Calling
                <br />
                Playbook
              </p>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.045] text-[18px] text-[#F4F0E8]"
              >
                ×
              </button>
            </div>
            <nav className="grid gap-1 px-3 py-3" aria-label="Menu destinations">
              {(
                [
                  { tab: "home" as TopTab, label: "Explore — Home" },
                  { tab: "parts" as TopTab, label: "Parts — Browse all 8" },
                  { tab: "practice" as TopTab, label: "Practice — Rejection Drills" },
                  { tab: "library" as TopTab, label: "Library — 33 Real Calls" },
                ]
              ).map((item) => (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => goTop(item.tab)}
                  className="flex min-h-[50px] items-center rounded-xl px-4 text-left text-[15px] font-medium text-[#F4F0E8] transition hover:bg-white/[0.05] active:bg-white/[0.08]"
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  push({ name: "reference" });
                }}
                className="flex min-h-[50px] items-center rounded-xl px-4 text-left text-[15px] font-medium text-[#C6A65F] transition hover:bg-white/[0.05]"
              >
                One-Page Reference
              </button>
            </nav>
            <div className="mt-auto border-t border-white/[0.08] px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenHelp();
                }}
                className="flex min-h-[48px] w-full items-center gap-2.5 rounded-xl border border-white/[0.12] bg-white/[0.045] px-4 text-[14px] font-medium text-[#B9BAC0]"
              >
                <HelpIcon size={16} className="text-[#F2C45D]" />
                <span>Help &amp; Playbook Guide</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
