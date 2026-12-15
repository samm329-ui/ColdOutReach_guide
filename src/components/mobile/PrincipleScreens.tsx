"use client";

import React, { useMemo, useState } from "react";
import { content, phraseSourceCalls, unescapeText } from "@/lib/model";
import EditorialQuote from "./EditorialQuote";

/** Check whether a paragraph is purely a quoted example line (e.g. `*"..."*`). */
function extractStandaloneQuote(raw: string): string | null {
  const cleaned = unescapeText(raw).trim();
  const m = cleaned.match(/^\*?"([^"]{12,})"\*?$/);
  return m ? m[1] : null;
}

function cleanProse(raw: string): string {
  return unescapeText(raw)
    .replace(/\*\*|__/g, "")
    .replace(/(^|\s)\*([^*\s][^*]*)\*(?=$|\s|[.,;:!?")])/g, "$1$2");
}

/** Quote lines embedded in a principle's paragraphs — used in Examples and Linked Calls. */
export function principleQuotes(n: number): string[] {
  const pr = content.part2.principles[n - 1];
  if (!pr) return [];
  const quotes: string[] = [];
  for (const p of pr.paras) {
    for (const m of unescapeText(p).matchAll(/"([^"]{12,})"/g)) {
      if (!quotes.includes(m[1])) quotes.push(m[1]);
    }
  }
  return quotes;
}

export function principleLinkedCalls(n: number): number[] {
  const nums = new Set<number>();
  for (const q of principleQuotes(n)) {
    for (const c of phraseSourceCalls(q)) nums.add(c);
  }
  return [...nums].sort((a, b) => a - b);
}

/* ------------------------------------------------------------------ */
/* Screen 03 — Core Principles list (Part 2 index)                     */
/* ------------------------------------------------------------------ */

interface PrincipleListProps {
  activeN: number;
  onSelectPrinciple: (n: number) => void;
  onOpenPrinciple: (n: number) => void;
}

export function PrincipleList({
  activeN,
  onSelectPrinciple,
  onOpenPrinciple,
}: PrincipleListProps) {
  const principles = content.part2.principles;

  return (
    <div className="playbook-scroll mobile-screen-enter min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8">
      <header className="relative overflow-hidden pb-5 pt-5">
        {/* Layered gold abstract accent, upper-right */}
        <svg
          aria-hidden="true"
          viewBox="0 0 240 140"
          className="pointer-events-none absolute -right-5 -top-2 h-[140px] w-[240px]"
        >
          <defs>
            <radialGradient id="pb-p2-bloom" cx="88%" cy="22%" r="70%">
              <stop offset="0%" stopColor="rgba(242,196,93,0.32)" />
              <stop offset="45%" stopColor="rgba(201,154,61,0.09)" />
              <stop offset="100%" stopColor="rgba(8,11,16,0)" />
            </radialGradient>
            <linearGradient id="pb-p2-stroke" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#C99A3D" stopOpacity="0" />
              <stop offset="45%" stopColor="#F2C45D" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#FFD978" stopOpacity="0.95" />
            </linearGradient>
          </defs>
          <ellipse cx="195" cy="36" rx="135" ry="75" fill="url(#pb-p2-bloom)" />
          <path d="M 38 128 C 92 90, 146 54, 240 -6" fill="none" stroke="url(#pb-p2-stroke)" strokeWidth="1.5" />
          <path d="M 64 136 C 118 98, 166 66, 240 20" fill="none" stroke="url(#pb-p2-stroke)" strokeWidth="0.9" strokeOpacity="0.55" />
        </svg>

        <p className="relative font-mono-tech text-[11px] font-semibold tracking-[0.18em] text-[#C6A65F]">
          PART 2
        </p>
        <h1 className="relative mt-1.5 font-serif text-[34px] font-medium leading-[1.08] text-[#F4F0E8]">
          Core Principles
        </h1>
        <p className="relative mt-2 text-[14px] leading-relaxed text-[#B9BAC0]">
          10 key principles from 33 real calls.
        </p>
      </header>

      {/* Horizontal numbered selectors 1–10 */}
      <div
        className="mb-5 grid grid-cols-10 items-center gap-1 min-[390px]:gap-1.5"
        role="group"
        aria-label="Select principle number"
      >
        {principles.map((pr) => {
          const active = pr.n === activeN;
          return (
            <button
              key={pr.n}
              type="button"
              onClick={() => {
                onSelectPrinciple(pr.n);
                onOpenPrinciple(pr.n);
              }}
              aria-label={`Principle ${pr.n}: ${unescapeText(pr.title)}`}
              aria-current={active ? "true" : undefined}
              className={`mx-auto flex aspect-square w-full max-w-[34px] items-center justify-center rounded-full border text-[11.5px] font-semibold transition active:scale-95 min-[390px]:text-[12.5px] ${
                active
                  ? "border-transparent bg-[linear-gradient(135deg,#E8B74E,#FFD978)] text-[#1A1408] shadow-[0_3px_14px_rgba(242,196,93,0.4)]"
                  : "border-white/[0.15] bg-white/[0.04] text-[#D2D4DA] hover:border-white/[0.28]"
              }`}
            >
              {pr.n}
            </button>
          );
        })}
      </div>

      {/* Principle sequence */}
      <ol className="grid gap-2.5">
        {principles.map((pr) => {
          const selected = pr.n === activeN;
          return (
            <li key={pr.n}>
              <button
                type="button"
                onClick={() => {
                  onSelectPrinciple(pr.n);
                  onOpenPrinciple(pr.n);
                }}
                aria-label={`Principle ${pr.n}: ${unescapeText(pr.title)}`}
                className={`flex min-h-[58px] w-full items-center gap-3.5 rounded-2xl border px-4 py-3 text-left transition active:scale-[0.99] ${
                  selected
                    ? "border-[rgba(230,183,88,0.62)] bg-[linear-gradient(105deg,rgba(242,196,93,0.16),rgba(26,32,42,0.85)_52%,rgba(13,17,25,0.92))] shadow-[0_6px_22px_rgba(242,196,93,0.08)]"
                    : "border-white/[0.10] bg-[#10151F]/80 hover:border-white/[0.20]"
                }`}
              >
                <span
                  className={`font-mono-tech text-[14px] font-semibold ${
                    selected ? "text-[#FFD978]" : "text-[#C6A65F]"
                  }`}
                >
                  {String(pr.n).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1 font-serif text-[17.5px] leading-snug text-[#F4F0E8]">
                  {unescapeText(pr.title)}
                </span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className={`shrink-0 ${selected ? "text-[#FFD978]" : "text-[#777E88]"}`}
                >
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Screen 04 — Principle Reader (full-screen reading environment)      */
/* ------------------------------------------------------------------ */

type ReaderTab = "content" | "examples" | "linked";

interface PrincipleReaderProps {
  n: number;
  onPrev: () => void;
  onNext: () => void;
  onOpenCall: (num: number) => void;
  onTabInteract?: (tab: ReaderTab) => void;
}

export function PrincipleReader({
  n,
  onPrev,
  onNext,
  onOpenCall,
  onTabInteract,
}: PrincipleReaderProps) {
  const [tab, setTab] = useState<ReaderTab>("content");
  const pr = content.part2.principles[n - 1];
  const total = content.part2.principles.length;
  const quotes = useMemo(() => principleQuotes(n), [n]);
  const linkedCalls = useMemo(() => principleLinkedCalls(n), [n]);

  if (!pr) return null;

  const tabs: { id: ReaderTab; label: string }[] = [
    { id: "content", label: "Content" },
    { id: "examples", label: "Examples" },
    { id: "linked", label: "Linked Calls" },
  ];

  const handleTab = (next: ReaderTab) => {
    setTab(next);
    onTabInteract?.(next);
  };

  return (
    <div className="mobile-screen-enter flex min-h-0 flex-1 flex-col">
      <div
        key={`pr-${n}`}
        className="playbook-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6"
      >
        <p className="pt-4 font-mono-tech text-[11px] font-semibold tracking-[0.18em] text-[#C6A65F]">
          PART 2 · PRINCIPLE {String(pr.n).padStart(2, "0")}
        </p>
        <h1 className="mt-2.5 font-serif text-[30px] font-medium leading-[1.12] text-[#F4F0E8] min-[390px]:text-[33px]">
          {unescapeText(pr.title)}
        </h1>

        {/* Content Navigation Tabs */}
        <div
          className="mt-5 flex border-b border-white/[0.11]"
          role="tablist"
          aria-label="Principle sections"
        >
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTab(t.id)}
                className={`relative min-h-[44px] flex-1 text-[13.5px] font-medium transition ${
                  active ? "text-[#F4F0E8]" : "text-[#777E88] hover:text-[#B9BAC0]"
                }`}
              >
                {t.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[#F2C45D] shadow-[0_0_8px_rgba(242,196,93,0.65)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="pt-5" role="tabpanel">
          {tab === "content" && (
            <div>
              <h2 className="font-mono-tech text-[11px] font-semibold tracking-[0.18em] text-[#C6A65F]">
                THE PRINCIPLE
              </h2>
              <div className="mt-3 space-y-4">
                {pr.paras.map((p, i) => {
                  const quote = extractStandaloneQuote(p);
                  if (quote) {
                    return (
                      <EditorialQuote
                        key={i}
                        quote={quote}
                        sourceCalls={phraseSourceCalls(quote)}
                        onOpenCall={onOpenCall}
                      />
                    );
                  }
                  return (
                    <p key={i} className="text-[15.5px] leading-[1.64] text-[#E9E5DA]">
                      {cleanProse(p)}
                    </p>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "examples" && (
            <div className="grid gap-3.5">
              {quotes.length === 0 ? (
                <p className="text-[14.5px] leading-relaxed text-[#777E88]">
                  This principle quotes no verbatim call lines directly.
                </p>
              ) : (
                quotes.map((q, i) => (
                  <EditorialQuote
                    key={i}
                    quote={q}
                    sourceCalls={phraseSourceCalls(q)}
                    onOpenCall={onOpenCall}
                  />
                ))
              )}
            </div>
          )}

          {tab === "linked" && (
            <div>
              <h2 className="font-mono-tech text-[11px] font-semibold tracking-[0.18em] text-[#C6A65F]">
                CALLS THAT USE THIS PRINCIPLE
              </h2>
              {linkedCalls.length === 0 ? (
                <p className="mt-3 text-[14.5px] leading-relaxed text-[#777E88]">
                  No call in the library is linked to this principle directly.
                </p>
              ) : (
                <div className="mt-4 grid gap-2.5">
                  {linkedCalls.map((cn) => {
                    const call = content.part6.calls[cn - 1];
                    return (
                      <button
                        key={cn}
                        type="button"
                        onClick={() => onOpenCall(cn)}
                        aria-label={`Open call C${String(cn).padStart(2, "0")}${call ? `: ${call.title}` : ""}`}
                        className="flex min-h-[58px] items-center gap-3.5 rounded-2xl border border-white/[0.11] bg-white/[0.04] px-4 py-3 text-left transition hover:border-[rgba(230,183,88,0.45)] active:scale-[0.99]"
                      >
                        <span className="font-mono-tech text-[12px] font-semibold text-[#FFD978]">
                          C{String(cn).padStart(2, "0")}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14.5px] font-medium text-[#F4F0E8]">
                            {call ? unescapeText(call.title) : `Call ${cn}`}
                          </span>
                          {call && (
                            <span className="mt-0.5 block text-[11.5px] text-[#777E88]">
                              {call.blocks.length} {call.blocks.length === 1 ? "turn" : "turns"}
                            </span>
                          )}
                        </span>
                        <span aria-hidden="true" className="shrink-0 text-[18px] text-[#777E88]">
                          ›
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Previous / Position / Next Footer */}
      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-white/[0.09] bg-[#0B0F17]/94 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
        <button
          type="button"
          onClick={onPrev}
          disabled={n <= 1}
          aria-label="Previous principle"
          className="flex h-11 w-12 items-center justify-center rounded-full border border-white/[0.16] bg-white/[0.03] text-[17px] text-[#F4F0E8] transition active:scale-95 disabled:opacity-35"
        >
          ←
        </button>
        <p className="font-mono-tech text-[12px] tracking-[0.08em] text-[#B9BAC0]" aria-live="polite">
          {n} of {total}
        </p>
        <button
          type="button"
          onClick={onNext}
          disabled={n >= total}
          aria-label="Next principle"
          className="flex h-11 w-12 items-center justify-center rounded-full bg-[linear-gradient(135deg,#E8B74E,#FFD978)] text-[17px] font-semibold text-[#1A1408] shadow-[0_4px_16px_rgba(242,196,93,0.3)] transition active:scale-95 disabled:opacity-35"
        >
          →
        </button>
      </footer>
    </div>
  );
}
