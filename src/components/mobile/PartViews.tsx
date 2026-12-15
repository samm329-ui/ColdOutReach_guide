"use client";

import React, { useMemo, useState } from "react";
import {
  content,
  phraseSourceCalls,
  recipeCallNumbers,
  unescapeText,
} from "@/lib/model";
import { STAGE_SHORT_LABELS } from "@/lib/geometry";
import GlassSurface from "./GlassSurface";
import { SearchIcon } from "../PlaybookIcons";

function cleanText(raw: string): string {
  return unescapeText(raw)
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(^|\s)\*([^*\s][^*]*)\*(?=$|\s|[.,;:!?")])/g, "$1$2");
}

/* ------------------------------------------------------------------ */
/* Part 1 — Anatomy of a Cold Call                                     */
/* ------------------------------------------------------------------ */

export function MobileAnatomyView({
  initialStep,
  onOpenReference,
}: {
  initialStep?: number;
  onOpenReference: () => void;
}) {
  const p1 = content.part1;
  const [activeStep, setActiveStep] = useState<number>(initialStep ?? 1);
  const [practiceOrder, setPracticeOrder] = useState<number[]>([]);
  const [orderChecked, setOrderChecked] = useState<boolean | null>(null);
  const scrambled = [3, 1, 4, 2, 7, 5, 8, 6];

  const currentStep = p1.steps.find((s) => s.n === activeStep) ?? p1.steps[0];

  const toggleOrder = (n: number) => {
    setOrderChecked(null);
    setPracticeOrder((prev) =>
      prev.includes(n) ? prev.slice(0, prev.indexOf(n)) : prev.length < 8 ? [...prev, n] : prev,
    );
  };

  return (
    <div className="playbook-scroll mobile-screen-enter min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8">
      <header className="pb-4 pt-5">
        <p className="font-mono-tech text-[11px] font-semibold tracking-[0.18em] text-[#C6A65F]">
          PART 1
        </p>
        <h1 className="mt-1.5 font-serif text-[32px] font-medium leading-[1.08] text-[#F4F0E8]">
          Anatomy of a Cold Call
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-[#B9BAC0]">
          {cleanText(p1.intro)}
        </p>
      </header>

      {/* Step selector pills 1-8 */}
      <div className="mb-4 grid grid-cols-8 gap-1.5" role="group" aria-label="Select call step">
        {p1.steps.map((s) => {
          const active = s.n === activeStep;
          return (
            <button
              key={s.n}
              type="button"
              onClick={() => setActiveStep(s.n)}
              aria-current={active ? "true" : undefined}
              className={`flex h-11 items-center justify-center rounded-full border font-mono-tech text-[12px] font-semibold transition ${
                active
                  ? "border-transparent bg-[linear-gradient(135deg,#E8B74E,#FFD978)] text-[#1A1408]"
                  : "border-white/[0.14] bg-white/[0.04] text-[#D2D4DA]"
              }`}
            >
              {s.n}
            </button>
          );
        })}
      </div>

      {/* Focused Step Card */}
      {currentStep && (
        <GlassSurface goldEdge className="p-5">
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-[11px] font-semibold tracking-[0.16em] text-[#F2C45D]">
              STEP {String(currentStep.n).padStart(2, "0")} · {STAGE_SHORT_LABELS[currentStep.n - 1]?.toUpperCase()}
            </span>
            <button
              type="button"
              onClick={onOpenReference}
              className="text-[12px] font-medium text-[#C6A65F] underline underline-offset-4"
            >
              Reference →
            </button>
          </div>
          <h2 className="mt-2.5 font-serif text-[23px] font-medium leading-snug text-[#F4F0E8]">
            {cleanText(currentStep.do)}
          </h2>
          <p className="mt-3 border-t border-white/[0.09] pt-3 font-serif text-[16px] italic leading-relaxed text-[#E9E5DA]">
            “{cleanText(currentStep.sounds)}”
          </p>
        </GlassSurface>
      )}

      {/* All 8 Steps List */}
      <div className="mt-5 space-y-2">
        {p1.steps.map((s) => (
          <button
            key={s.n}
            type="button"
            onClick={() => setActiveStep(s.n)}
            className={`flex w-full items-start gap-3.5 rounded-2xl border px-4 py-3 text-left transition ${
              s.n === activeStep
                ? "border-[rgba(230,183,88,0.55)] bg-[rgba(242,196,93,0.10)]"
                : "border-white/[0.10] bg-white/[0.035]"
            }`}
          >
            <span className="mt-0.5 font-mono-tech text-[12px] font-semibold text-[#F2C45D]">
              {String(s.n).padStart(2, "0")}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-serif text-[16.5px] leading-snug text-[#F4F0E8]">
                {cleanText(s.do)}
              </span>
              <span className="mt-0.5 block text-[12.5px] text-[#777E88]">
                {STAGE_SHORT_LABELS[s.n - 1]}
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* 60-Second Rule & Outcomes */}
      <GlassSurface className="mt-6 space-y-4 p-4">
        <div>
          <p className="font-mono-tech text-[10.5px] font-semibold tracking-[0.16em] text-[#C6A65F]">
            {p1.ruleHeading.toUpperCase()}
          </p>
          <div className="mt-2 space-y-2 text-[14px] leading-relaxed text-[#D2D4DA]">
            {p1.ruleParas.map((p, i) => (
              <p key={i}>{cleanText(p)}</p>
            ))}
          </div>
        </div>
        <div className="border-t border-white/[0.09] pt-3">
          <p className="font-mono-tech text-[10.5px] font-semibold tracking-[0.16em] text-[#C6A65F]">
            {p1.outcomesHeading.toUpperCase()}
          </p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[14px] leading-relaxed text-[#E9E5DA]">
            {p1.outcomes.map((o, i) => (
              <li key={i}>{cleanText(o)}</li>
            ))}
          </ol>
          <p className="mt-3 font-serif text-[14.5px] italic text-[#B9BAC0]">
            {cleanText(p1.closingLine)}
          </p>
        </div>
      </GlassSurface>

      {/* Sequence Check Exercise */}
      <GlassSurface className="mt-5 p-4">
        <p className="font-mono-tech text-[10.5px] font-semibold tracking-[0.16em] text-[#C6A65F]">
          SEQUENCE EXERCISE
        </p>
        <p className="mt-1.5 font-serif text-[18px] text-[#F4F0E8]">
          Tap the 8 steps in the correct call order.
        </p>
        <div className="mt-3 grid gap-2">
          {scrambled.map((n) => {
            const pos = practiceOrder.indexOf(n);
            const step = p1.steps.find((s) => s.n === n);
            return (
              <button
                key={n}
                type="button"
                onClick={() => toggleOrder(n)}
                className={`flex min-h-[44px] items-center gap-3 rounded-xl border px-3.5 py-2 text-left text-[13.5px] transition ${
                  pos >= 0
                    ? "border-[rgba(230,183,88,0.6)] bg-[rgba(242,196,93,0.14)] text-[#F4F0E8]"
                    : "border-white/[0.11] bg-white/[0.03] text-[#D2D4DA]"
                }`}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[rgba(230,183,88,0.5)] font-mono-tech text-[11px] font-semibold text-[#FFD978]">
                  {pos >= 0 ? pos + 1 : "·"}
                </span>
                <span>{step ? cleanText(step.do) : ""}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center gap-2.5">
          <button
            type="button"
            disabled={practiceOrder.length !== 8}
            onClick={() => setOrderChecked(practiceOrder.every((n, i) => n === i + 1))}
            className="flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-[linear-gradient(90deg,#E8B74E,#FFD978)] text-[13px] font-semibold text-[#1A1408] disabled:opacity-40"
          >
            Check Order
          </button>
          <button
            type="button"
            onClick={() => {
              setPracticeOrder([]);
              setOrderChecked(null);
            }}
            className="flex min-h-[44px] items-center justify-center rounded-full border border-white/[0.14] px-4 text-[13px] text-[#B9BAC0]"
          >
            Reset
          </button>
        </div>
        {orderChecked !== null && (
          <p className="mt-2.5 text-[13px] text-[#FFD978]">
            {orderChecked ? "Exact 1–8 sequence." : "Not in order yet — adjust and try again."}
          </p>
        )}
      </GlassSurface>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Part 3 — Objection & Rejection Playbook                           */
/* ------------------------------------------------------------------ */

export function MobileObjectionsView({
  initialCode,
  initialRefTable = false,
  onOpenCall,
}: {
  initialCode?: string;
  initialRefTable?: boolean;
  onOpenCall: (num: number) => void;
}) {
  const [tab, setTab] = useState<"recipes" | "table">(initialRefTable ? "table" : "recipes");
  const [selectedCode, setSelectedCode] = useState<string | null>(initialCode ?? null);

  const selectedRecipe = useMemo(
    () => content.part3.recipes.find((r) => r.code === selectedCode) ?? null,
    [selectedCode],
  );

  if (selectedRecipe) {
    const linked = recipeCallNumbers(selectedRecipe.fromLine);
    return (
      <div className="playbook-scroll mobile-screen-enter min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8">
        <div className="pt-4">
          <button
            type="button"
            onClick={() => setSelectedCode(null)}
            className="inline-flex min-h-[44px] items-center text-[13px] font-medium text-[#C6A65F]"
          >
            ← All 8 Recipes
          </button>
          <p className="mt-3 font-mono-tech text-[11px] font-semibold tracking-[0.18em] text-[#C6A65F]">
            PART 3 · RECIPE {selectedRecipe.code}
          </p>
          <h1 className="mt-1.5 font-serif text-[30px] font-medium leading-[1.12] text-[#F4F0E8]">
            {cleanText(selectedRecipe.title)}
          </h1>
          {selectedRecipe.fromLine && (
            <p className="mt-2 text-[13px] italic text-[#B9BAC0]">
              {cleanText(selectedRecipe.fromLine)}
            </p>
          )}
        </div>

        <div className="mt-5 space-y-3">
          {selectedRecipe.steps.map((st, i) => (
            <GlassSurface key={i} goldEdge={i === 0} className="p-4">
              {st.label && (
                <p className="font-mono-tech text-[10.5px] font-semibold tracking-[0.16em] text-[#F2C45D]">
                  {st.label.toUpperCase()}
                </p>
              )}
              <div className="mt-1.5 space-y-2 text-[15px] leading-relaxed text-[#F4F0E8]">
                {st.paras.map((p, j) => (
                  <p key={j}>{cleanText(p)}</p>
                ))}
              </div>
            </GlassSurface>
          ))}
        </div>

        {linked.length > 0 && (
          <div className="mt-5">
            <p className="font-mono-tech text-[10.5px] font-semibold tracking-[0.16em] text-[#C6A65F]">
              SOURCE CALLS
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {linked.map((cn) => (
                <button
                  key={cn}
                  type="button"
                  onClick={() => onOpenCall(cn)}
                  className="min-h-[44px] rounded-full border border-[rgba(230,183,88,0.45)] bg-[rgba(242,196,93,0.1)] px-3.5 font-mono-tech text-[12px] font-semibold text-[#FFD978]"
                >
                  C{String(cn).padStart(2, "0")}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="playbook-scroll mobile-screen-enter min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8">
      <header className="pb-4 pt-5">
        <p className="font-mono-tech text-[11px] font-semibold tracking-[0.18em] text-[#C6A65F]">
          PART 3
        </p>
        <h1 className="mt-1.5 font-serif text-[31px] font-medium leading-[1.1] text-[#F4F0E8]">
          Objection &amp; Rejection Playbook
        </h1>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[#B9BAC0]">
          {cleanText(content.part3.intro)}
        </p>
      </header>

      <div className="mb-5 flex border-b border-white/[0.11]" role="tablist">
        {(
          [
            { id: "recipes", label: "8 Response Recipes" },
            { id: "table", label: "Quick Table (13)" },
          ] as const
        ).map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`relative min-h-[44px] flex-1 text-[13.5px] font-medium ${
                active ? "text-[#F4F0E8]" : "text-[#777E88]"
              }`}
            >
              {t.label}
              {active && (
                <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[#F2C45D]" />
              )}
            </button>
          );
        })}
      </div>

      {tab === "recipes" ? (
        <div className="grid gap-2.5">
          {content.part3.recipes.map((r) => (
            <button
              key={r.code}
              type="button"
              onClick={() => setSelectedCode(r.code)}
              className="flex min-h-[60px] w-full items-center gap-3.5 rounded-2xl border border-white/[0.11] bg-white/[0.04] px-4 py-3 text-left transition hover:border-[rgba(230,183,88,0.45)]"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[rgba(230,183,88,0.5)] font-mono-tech text-[12px] font-semibold text-[#F2C45D]">
                {r.code}
              </span>
              <span className="min-w-0 flex-1 font-serif text-[17.5px] leading-snug text-[#F4F0E8]">
                {cleanText(r.title)}
              </span>
              <span aria-hidden="true" className="text-[18px] text-[#777E88]">›</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {content.part3.table.map((row, i) => {
            const nums = recipeCallNumbers(row.calls);
            return (
              <GlassSurface key={i} className="space-y-2.5 p-4">
                <p className="font-mono-tech text-[10px] font-semibold tracking-[0.16em] text-[#C6A65F]">
                  WHAT YOU HEAR
                </p>
                <p className="font-serif text-[17px] text-[#F4F0E8]">{cleanText(row.hear)}</p>
                <p className="border-t border-white/[0.08] pt-2 text-[13.5px] text-[#B9BAC0]">
                  <strong className="text-[#F4F0E8]">Do: </strong>
                  {cleanText(row.do)}
                </p>
                <p className="font-serif text-[14.5px] italic text-[#E9E5DA]">
                  {cleanText(row.keyLine)}
                </p>
                {nums.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {nums.map((cn) => (
                      <button
                        key={cn}
                        type="button"
                        onClick={() => onOpenCall(cn)}
                        className="rounded-full border border-[rgba(230,183,88,0.45)] px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold text-[#FFD978]"
                      >
                        C{String(cn).padStart(2, "0")}
                      </button>
                    ))}
                  </div>
                )}
              </GlassSurface>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Part 4 — Phrase Bank                                                */
/* ------------------------------------------------------------------ */

export function MobilePhraseBankView({
  initialCat = 1,
  onOpenCall,
}: {
  initialCat?: number;
  onOpenCall: (num: number) => void;
}) {
  const [catIdx, setCatIdx] = useState(Math.max(0, initialCat - 1));
  const [query, setQuery] = useState("");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const cats = content.part4.categories;
  const activeCat = cats[catIdx] ?? cats[0];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeCat.phrases
      .map((ph, i) => ({ ph, i }))
      .filter((item) => !q || cleanText(item.ph).toLowerCase().includes(q));
  }, [activeCat.phrases, query]);

  const copyPhrase = async (idx: number, text: string) => {
    try {
      await navigator.clipboard.writeText(cleanText(text));
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx((c) => (c === idx ? null : c)), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="playbook-scroll mobile-screen-enter min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8">
      <header className="pb-4 pt-5">
        <p className="font-mono-tech text-[11px] font-semibold tracking-[0.18em] text-[#C6A65F]">
          PART 4
        </p>
        <h1 className="mt-1.5 font-serif text-[32px] font-medium leading-[1.08] text-[#F4F0E8]">
          Phrase Bank
        </h1>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[#B9BAC0]">
          {cleanText(content.part4.intro)}
        </p>
      </header>

      {/* Category chips */}
      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {cats.map((c, idx) => {
          const active = idx === catIdx;
          return (
            <button
              key={c.name}
              type="button"
              onClick={() => setCatIdx(idx)}
              className={`min-h-[44px] shrink-0 rounded-full px-3.5 text-[12.5px] font-medium transition ${
                active
                  ? "bg-[linear-gradient(90deg,#E8B74E,#FFD978)] font-semibold text-[#1A1408]"
                  : "border border-white/[0.12] bg-white/[0.04] text-[#B9BAC0]"
              }`}
            >
              {c.name} ({c.phrases.length})
            </button>
          );
        })}
      </div>

      {/* Filter input */}
      <div className="mb-4 flex h-11 items-center gap-2.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3.5">
        <SearchIcon size={16} className="shrink-0 text-[#B9BAC0]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Filter ${activeCat.name.toLowerCase()}...`}
          aria-label={`Filter phrases in ${activeCat.name}`}
          className="min-w-0 flex-1 bg-transparent text-[14px] text-[#F4F0E8] placeholder:text-[#777E88] focus:outline-none"
        />
      </div>

      <div className="space-y-3">
        {filtered.map(({ ph, i }) => {
          const sources = phraseSourceCalls(ph);
          const copied = copiedIdx === i;
          return (
            <GlassSurface key={i} goldEdge className="p-4">
              <p className="font-serif text-[17px] leading-snug text-[#F4F0E8]">
                {cleanText(ph)}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#777E88]">
                  {sources.length > 0 ? (
                    sources.map((cn) => (
                      <button
                        key={cn}
                        type="button"
                        onClick={() => onOpenCall(cn)}
                        className="rounded-full border border-[rgba(230,183,88,0.45)] px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold text-[#FFD978]"
                      >
                        C{String(cn).padStart(2, "0")}
                      </button>
                    ))
                  ) : (
                    <span>Playbook template</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => copyPhrase(i, ph)}
                  className="min-h-[44px] rounded-full border border-white/[0.14] bg-white/[0.04] px-3 text-[12px] font-medium text-[#E9E5DA]"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </GlassSurface>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Part 5 — Do's and Don'ts                                            */
/* ------------------------------------------------------------------ */

export function MobileDosDontsView({ initialPair }: { initialPair?: number }) {
  const p5 = content.part5;
  return (
    <div className="playbook-scroll mobile-screen-enter min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8">
      <header className="pb-4 pt-5">
        <p className="font-mono-tech text-[11px] font-semibold tracking-[0.18em] text-[#C6A65F]">
          PART 5
        </p>
        <h1 className="mt-1.5 font-serif text-[32px] font-medium leading-[1.08] text-[#F4F0E8]">
          Do&apos;s and Don&apos;ts
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-[#B9BAC0]">
          {cleanText(p5.note)}
        </p>
      </header>

      <GlassSurface goldEdge className="mb-5 p-4">
        <p className="font-mono-tech text-[10.5px] font-semibold tracking-[0.16em] text-[#C6A65F]">
          {p5.checkHeading.toUpperCase()}
        </p>
        <ol className="mt-2.5 space-y-2">
          {p5.checklist.map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-[14px] leading-relaxed text-[#E9E5DA]">
              <span className="mt-0.5 font-mono-tech text-[11.5px] font-semibold text-[#F2C45D]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>{cleanText(item)}</span>
            </li>
          ))}
        </ol>
      </GlassSurface>

      <div className="space-y-3.5">
        {p5.pairs.map((pair, idx) => {
          const highlighted = initialPair === idx + 1;
          return (
            <div
              key={idx}
              className={`space-y-2 rounded-2xl border p-3.5 ${
                highlighted
                  ? "border-[rgba(230,183,88,0.55)] bg-[rgba(242,196,93,0.06)]"
                  : "border-white/[0.10] bg-white/[0.025]"
              }`}
            >
              <p className="font-mono-tech text-[10px] font-semibold tracking-[0.16em] text-[#C6A65F]">
                PAIR {String(idx + 1).padStart(2, "0")}
              </p>
              <div className="rounded-xl border border-[rgba(230,183,88,0.3)] bg-[rgba(242,196,93,0.08)] px-3.5 py-2.5">
                <p className="font-mono-tech text-[10px] font-semibold tracking-[0.14em] text-[#FFD978]">
                  DO
                </p>
                <p className="mt-1 text-[14.5px] leading-snug text-[#F4F0E8]">{cleanText(pair.do)}</p>
              </div>
              <div className="rounded-xl border border-[rgba(217,123,108,0.32)] bg-[rgba(217,123,108,0.06)] px-3.5 py-2.5">
                <p className="font-mono-tech text-[10px] font-semibold tracking-[0.14em] text-[var(--danger)]">
                  DON&apos;T
                </p>
                <p className="mt-1 text-[14px] leading-snug text-[#D2D4DA]">{cleanText(pair.dont)}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
