"use client";

import React, { useRef, useState } from "react";
import { content, unescapeText, type Drill } from "@/lib/model";

function cleanDrillText(raw: string): string {
  return unescapeText(raw)
    .replace(/\*\*|__/g, "")
    .replace(/(^|\s)\*([^*\s][^*]*)\*(?=$|\s|[.,;:!?")])/g, "$1$2");
}

function drillSummary(drill: Drill): string {
  const goalBlock = drill.blocks.find((b) => b.label === "Goal");
  if (!goalBlock) return "";
  return cleanDrillText(goalBlock.paras.join(" "));
}

function drillMeta(drill: Drill): { duration: string; level: string } {
  const goal = drillSummary(drill).toLowerCase();
  const level = /hostile|high|pricing|already|rude/.test(goal)
    ? "Advanced"
    : /polite|no answer|voicemail|wrong/.test(goal)
      ? "Foundational"
      : "Intermediate";
  return {
    duration: `~${Math.max(2, Math.min(6, drill.blocks.length - 1))} min`,
    level,
  };
}

interface RejectionDrillsProps {
  selectedCode?: string;
  practicing?: boolean;
  onSelectDrill: (code: string) => void;
  onStartPractice: (code: string) => void;
  onExitPractice: () => void;
}

export default function RejectionDrills({
  selectedCode,
  practicing = false,
  onSelectDrill,
  onStartPractice,
  onExitPractice,
}: RejectionDrillsProps) {
  const drills = content.part7.drills;
  const activeIdx = Math.max(
    0,
    selectedCode ? drills.findIndex((d) => d.code === selectedCode) : 0,
  );
  const activeDrill = drills[activeIdx] ?? drills[0];
  const [showAllModal, setShowAllModal] = useState(false);

  // Practice mode state (preserves DrillCard interaction model: progressive reveal + Read All)
  const [practiceMode, setPracticeMode] = useState<"practice" | "read">("practice");
  const [revealed, setRevealed] = useState(1);

  const touchStartX = useRef<number | null>(null);

  const goIndex = (nextIdx: number) => {
    const wrapped = (nextIdx + drills.length) % drills.length;
    onSelectDrill(drills[wrapped].code);
    setRevealed(1);
  };

  if (practicing && activeDrill) {
    const visible =
      practiceMode === "read" ? activeDrill.blocks : activeDrill.blocks.slice(0, revealed);

    return (
      <div className="mobile-screen-enter flex min-h-0 flex-1 flex-col">
        <div className="playbook-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-tech text-[11px] font-semibold tracking-[0.18em] text-[#C6A65F]">
              PART 7 · DRILL {activeDrill.code} ({activeIdx + 1} OF {drills.length})
            </span>
            <span className="rounded-full border border-[rgba(230,183,88,0.45)] bg-[rgba(242,196,93,0.12)] px-2.5 py-0.5 font-mono-tech text-[9.5px] font-bold tracking-[0.1em] text-[#FFD978]">
              NEW PRACTICE TEXT
            </span>
          </div>

          <h1 className="mt-2 font-serif text-[27px] font-medium leading-[1.15] text-[#F4F0E8]">
            {unescapeText(activeDrill.title)}
          </h1>

          {/* Mode switch matching ContextPanel DrillCard */}
          <div className="mt-4 flex gap-2" role="group" aria-label="Drill mode">
            <button
              type="button"
              aria-pressed={practiceMode === "practice"}
              onClick={() => {
                setPracticeMode("practice");
                setRevealed(1);
              }}
              className={`min-h-[44px] rounded-full px-4 text-[12.5px] font-semibold transition ${
                practiceMode === "practice"
                  ? "bg-[linear-gradient(90deg,#E8B74E,#FFD978)] text-[#1A1408]"
                  : "border border-white/[0.14] bg-white/[0.04] text-[#B9BAC0]"
              }`}
            >
              Practice Mode
            </button>
            <button
              type="button"
              aria-pressed={practiceMode === "read"}
              onClick={() => setPracticeMode("read")}
              className={`min-h-[44px] rounded-full px-4 text-[12.5px] font-semibold transition ${
                practiceMode === "read"
                  ? "bg-[linear-gradient(90deg,#E8B74E,#FFD978)] text-[#1A1408]"
                  : "border border-white/[0.14] bg-white/[0.04] text-[#B9BAC0]"
              }`}
            >
              Read All
            </button>
          </div>

          {/* Progressive Scenario Blocks */}
          <div className="mt-4 space-y-3">
            {visible.map((b, i) => {
              const isYou = b.label === "Caller";
              const isThey = /^If they say|^If no|^If not/i.test(b.label);
              const isDont = /^Do not/i.test(b.label);
              return (
                <div
                  key={i}
                  className={`rounded-2xl border px-4 py-3.5 ${
                    isYou
                      ? "border-[rgba(230,183,88,0.5)] bg-[linear-gradient(145deg,rgba(242,196,93,0.12),rgba(20,26,35,0.9))]"
                      : isDont
                        ? "border-[rgba(217,123,108,0.45)] bg-[rgba(217,123,108,0.08)]"
                        : isThey
                          ? "border-white/[0.12] bg-[#131A26]/90"
                          : "border-white/[0.10] bg-white/[0.04]"
                  }`}
                >
                  <p
                    className={`font-mono-tech text-[10px] font-semibold tracking-[0.16em] ${
                      isYou
                        ? "text-[#FFD978]"
                        : isDont
                          ? "text-[var(--danger)]"
                          : isThey
                            ? "text-[#93C4D8]"
                            : "text-[#C6A65F]"
                    }`}
                  >
                    {(isYou ? "YOU SAY" : b.label).toUpperCase()}
                  </p>
                  {b.paras.map((p, j) => (
                    <p key={j} className="mt-1.5 text-[15px] leading-[1.6] text-[#F4F0E8]">
                      {cleanDrillText(p)}
                    </p>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        {/* Sticky Practice Action Footer */}
        <footer className="shrink-0 space-y-2.5 border-t border-white/[0.09] bg-[#0B0F17]/95 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
          {practiceMode === "practice" && revealed < activeDrill.blocks.length ? (
            <button
              type="button"
              onClick={() => setRevealed((r) => Math.min(r + 1, activeDrill.blocks.length))}
              className="flex h-[48px] w-full items-center justify-center rounded-full bg-[linear-gradient(90deg,#E8B74E,#FFD978)] text-[14.5px] font-semibold text-[#1A1408] shadow-[0_6px_22px_rgba(242,196,93,0.28)] transition active:scale-[0.985]"
            >
              Reveal Next Step ({revealed}/{activeDrill.blocks.length})
            </button>
          ) : practiceMode === "practice" ? (
            <button
              type="button"
              onClick={() => setRevealed(1)}
              className="flex h-[48px] w-full items-center justify-center rounded-full border border-[rgba(230,183,88,0.5)] bg-[rgba(242,196,93,0.12)] text-[14.5px] font-semibold text-[#FFD978] transition active:scale-[0.985]"
            >
              Restart Practice Drill
            </button>
          ) : null}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onExitPractice}
              className="min-h-[44px] text-[12.5px] font-medium text-[#B9BAC0] hover:text-[#F4F0E8]"
            >
              ← All Scenarios
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goIndex(activeIdx - 1)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.14] text-[#F4F0E8]"
                aria-label="Previous drill"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => goIndex(activeIdx + 1)}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[rgba(230,183,88,0.45)] text-[#FFD978]"
                aria-label="Next drill"
              >
                →
              </button>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  const meta = drillMeta(activeDrill);

  return (
    <div className="playbook-scroll mobile-screen-enter flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 pb-6">
      {/* Intro with restrained gold target graphic */}
      <header className="relative overflow-hidden pb-4 pt-5">
        <svg
          aria-hidden="true"
          viewBox="0 0 140 120"
          className="pointer-events-none absolute -right-4 -top-1 h-[120px] w-[140px] opacity-85"
        >
          <defs>
            <radialGradient id="pb-target-glow" cx="65%" cy="42%" r="60%">
              <stop offset="0%" stopColor="rgba(242,196,93,0.28)" />
              <stop offset="100%" stopColor="rgba(8,11,16,0)" />
            </radialGradient>
          </defs>
          <rect width="140" height="120" fill="url(#pb-target-glow)" />
          <circle cx="96" cy="52" r="40" fill="none" stroke="rgba(242,196,93,0.28)" strokeWidth="1" />
          <circle cx="96" cy="52" r="24" fill="none" stroke="rgba(255,217,120,0.42)" strokeWidth="1.1" />
          <circle cx="96" cy="52" r="8" fill="none" stroke="#FFD978" strokeWidth="1.3" />
          <circle cx="96" cy="52" r="2.5" fill="#FFD978" />
        </svg>

        <p className="relative font-mono-tech text-[11px] font-semibold tracking-[0.18em] text-[#C6A65F]">
          PART 7
        </p>
        <h1 className="relative mt-1.5 font-serif text-[32px] font-medium leading-[1.08] text-[#F4F0E8]">
          Rejection Drills
        </h1>
        <p className="relative mt-1.5 text-[14px] leading-relaxed text-[#B9BAC0]">
          8 practice scenarios from real calls.
        </p>
      </header>

      {/* Layered Floating Practice Stack */}
      <div
        className="relative mx-auto my-auto w-full max-w-[360px] py-3"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
          touchStartX.current = null;
          if (dx < -45) goIndex(activeIdx + 1);
          else if (dx > 45) goIndex(activeIdx - 1);
        }}
      >
        {/* Decorative depth layers behind active card */}
        <div
          aria-hidden="true"
          className="absolute inset-x-3 bottom-1 top-6 rounded-[24px] border border-white/[0.08] bg-[#101622]/70"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-1.5 bottom-2 top-4 rounded-[24px] border border-[rgba(230,183,88,0.18)] bg-[#131A28]/80"
        />

        {/* Active Scenario Card */}
        <section
          aria-label={`Drill ${activeDrill.code}: ${unescapeText(activeDrill.title)}`}
          className="relative overflow-hidden rounded-[24px] border border-[rgba(230,183,88,0.48)] bg-[linear-gradient(155deg,rgba(242,196,93,0.11),rgba(20,27,39,0.95)_38%,rgba(11,15,23,0.98))] p-6 shadow-[0_22px_48px_rgba(0,0,0,0.52)]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-tech text-[12px] font-semibold tracking-[0.14em] text-[#F2C45D]">
              {String(activeIdx + 1).padStart(2, "0")} / {String(drills.length).padStart(2, "0")}
            </span>
            <span className="rounded-full border border-[rgba(230,183,88,0.38)] bg-[rgba(242,196,93,0.1)] px-2.5 py-0.5 font-mono-tech text-[9.5px] font-semibold tracking-[0.08em] text-[#FFD978]">
              NEW PRACTICE TEXT
            </span>
          </div>

          <h2 className="mt-4 font-serif text-[26px] font-medium leading-[1.15] text-[#F4F0E8]">
            {unescapeText(activeDrill.title)}
          </h2>

          <p className="mt-3 text-[14px] leading-relaxed text-[#B9BAC0]">
            {drillSummary(activeDrill)}
          </p>

          <div className="mt-5 flex items-center gap-5 border-t border-white/[0.09] pt-4 text-[12.5px] text-[#D2D4DA]">
            <span className="flex items-center gap-1.5">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.7" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" strokeLinecap="round" />
              </svg>
              {meta.duration}
            </span>
            <span className="flex items-center gap-1.5">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.7" aria-hidden="true">
                <path d="M5 18v-4M10 18v-8M15 18v-11M20 18v-13" strokeLinecap="round" />
              </svg>
              {meta.level}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setPracticeMode("practice");
              setRevealed(1);
              onStartPractice(activeDrill.code);
            }}
            className="mt-5 flex h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(90deg,#E8B74E,#FFD978)] text-[15px] font-semibold text-[#1A1408] shadow-[0_8px_24px_rgba(242,196,93,0.28)] transition active:scale-[0.985]"
          >
            <span>Start Practice</span>
            <span aria-hidden="true">→</span>
          </button>
        </section>
      </div>

      {/* Pagination dots + View All Scenarios */}
      <div className="mt-2 flex flex-col items-center gap-3 pb-2">
        <div className="flex items-center gap-2" role="tablist" aria-label="Choose drill scenario">
          {drills.map((d, i) => {
            const active = i === activeIdx;
            return (
              <button
                key={d.code}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Scenario ${i + 1}: ${unescapeText(d.title)}`}
                onClick={() => goIndex(i)}
                className="flex h-11 w-11 items-center justify-center"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 rounded-full transition-all ${
                    active ? "w-5 bg-[#FFD978]" : "w-2 bg-white/[0.22]"
                  }`}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowAllModal(true)}
          className="min-h-[44px] text-[13px] font-medium text-[#C6A65F] underline decoration-[#C6A65F]/40 underline-offset-4 hover:text-[#FFD978]"
        >
          View All Scenarios
        </button>
      </div>

      {/* All Scenarios Drawer */}
      {showAllModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label="All rejection drill scenarios">
          <div
            className="backdrop-enter fixed inset-0 bg-black/75 backdrop-blur-[2px]"
            onClick={() => setShowAllModal(false)}
            aria-hidden="true"
          />
          <div className="sheet-rise relative z-10 flex max-h-[82dvh] w-full flex-col rounded-t-[24px] border-t border-white/[0.14] bg-[#0D1119] pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <p className="font-serif text-[20px] font-medium text-[#F4F0E8]">
                All 8 Rejection Drills
              </p>
              <button
                type="button"
                onClick={() => setShowAllModal(false)}
                aria-label="Close scenarios list"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.06] text-[18px] text-[#F4F0E8]"
              >
                ×
              </button>
            </div>
            <div className="playbook-scroll min-h-0 flex-1 space-y-2 overflow-y-auto px-5 py-4">
              {drills.map((d, i) => (
                <button
                  key={d.code}
                  type="button"
                  onClick={() => {
                    setShowAllModal(false);
                    setPracticeMode("practice");
                    setRevealed(1);
                    onStartPractice(d.code);
                  }}
                  className={`flex min-h-[56px] w-full items-center gap-3.5 rounded-2xl border px-4 py-3 text-left transition ${
                    i === activeIdx
                      ? "border-[rgba(230,183,88,0.55)] bg-[rgba(242,196,93,0.10)]"
                      : "border-white/[0.10] bg-white/[0.04]"
                  }`}
                >
                  <span className="font-mono-tech text-[13px] font-semibold text-[#F2C45D]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1 font-serif text-[16.5px] text-[#F4F0E8]">
                    {unescapeText(d.title)}
                  </span>
                  <span aria-hidden="true" className="text-[#777E88]">›</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
