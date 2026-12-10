"use client";

import React, { useMemo, useState } from "react";
import { content, unescapeText } from "@/lib/model";
import GlassSurface from "./GlassSurface";
import GoldWave from "./GoldWave";

interface ReferenceCard {
  code: string;
  title: string;
  subtitle: string;
  kind: "steps" | "objects" | "rules" | "stepPair";
  stepIndices?: number[];
}

function cleanRef(raw: string): string {
  return unescapeText(raw)
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(^|\s)\*([^*\s][^*]*)\*(?=$|\s|[.,;:!?")])/g, "$1$2");
}

const REFERENCE_CARDS: ReferenceCard[] = [
  {
    code: "S1",
    title: "The Call Structure\n(8 Steps)",
    subtitle: "Complete 8-step call flow from name to confirm.",
    kind: "steps",
  },
  {
    code: "S2",
    title: "Objection Handlers",
    subtitle: "8 verbatim responses to common pushbacks.",
    kind: "objects",
  },
  {
    code: "S3",
    title: "The 8 Core Rules",
    subtitle: "Non-negotiable standards on every dial.",
    kind: "rules",
  },
  {
    code: "S4",
    title: "Open & Time Promise",
    subtitle: "Steps 1–2: Name, cold call admission, two minutes.",
    kind: "stepPair",
    stepIndices: [0, 1],
  },
  {
    code: "S5",
    title: "Permission & Insight",
    subtitle: "Steps 3–4: Ask permission, drop one sharp observation.",
    kind: "stepPair",
    stepIndices: [2, 3],
  },
  {
    code: "S6",
    title: "Discovery & Analogy",
    subtitle: "Steps 5–6: Two discovery questions, value with analogy.",
    kind: "stepPair",
    stepIndices: [4, 5],
  },
  {
    code: "S7",
    title: "Close & Confirm",
    subtitle: "Steps 7–8: Specific next step and out-loud confirmation.",
    kind: "stepPair",
    stepIndices: [6, 7],
  },
  {
    code: "S8",
    title: "End-of-Call Check",
    subtitle: "Meeting, dated next step, or clean exit.",
    kind: "rules",
  },
];

interface ReferenceLibraryProps {
  onOpenStep: (stepNum: number) => void;
}

export default function ReferenceLibrary({ onOpenStep }: ReferenceLibraryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [openedCard, setOpenedCard] = useState<number | null>(null);

  const activeCard = REFERENCE_CARDS[activeIndex] ?? REFERENCE_CARDS[0];
  const remainingCards = useMemo(
    () => REFERENCE_CARDS.map((c, idx) => ({ card: c, idx })).filter((x) => x.idx !== activeIndex),
    [activeIndex],
  );

  if (openedCard !== null) {
    const card = REFERENCE_CARDS[openedCard] ?? REFERENCE_CARDS[0];
    return (
      <div className="playbook-scroll mobile-screen-enter min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8">
        <div className="pt-4">
          <button
            type="button"
            onClick={() => setOpenedCard(null)}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-[13px] font-medium text-[#C6A65F] hover:text-[#FFD978]"
          >
            ← Back to Reference Cards
          </button>
          <p className="mt-3 font-mono-tech text-[11px] font-semibold tracking-[0.18em] text-[#C6A65F]">
            PART 8 · {card.code}
          </p>
          <h1 className="mt-1.5 font-serif text-[30px] font-medium leading-[1.12] text-[#F4F0E8]">
            {card.title.replace("\n", " ")}
          </h1>
          <p className="mt-1.5 text-[14px] text-[#B9BAC0]">{card.subtitle}</p>
        </div>

        <div className="mt-5 space-y-3">
          {card.kind === "steps" &&
            content.part8.steps.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onOpenStep(i + 1)}
                className="flex w-full items-start gap-3.5 rounded-2xl border border-white/[0.11] bg-white/[0.04] px-4 py-3.5 text-left transition hover:border-[rgba(230,183,88,0.45)]"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[rgba(230,183,88,0.5)] font-mono-tech text-[11.5px] font-semibold text-[#F2C45D]">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 text-[14.5px] leading-relaxed text-[#F4F0E8]">
                  {cleanRef(s)}
                </span>
                <span aria-hidden="true" className="text-[#777E88]">
                  ›
                </span>
              </button>
            ))}

          {card.kind === "objects" &&
            content.part8.objects.map((o, i) => (
              <GlassSurface key={i} className="space-y-2 p-4">
                <p className="font-mono-tech text-[10px] font-semibold tracking-[0.16em] text-[#777E88]">
                  THEY SAY
                </p>
                <p className="font-serif text-[17px] text-[#D2D4DA]">{cleanRef(o.say)}</p>
                <div className="border-t border-white/[0.08] pt-2">
                  <p className="font-mono-tech text-[10px] font-semibold tracking-[0.16em] text-[#F2C45D]">
                    YOU SAY
                  </p>
                  <p className="mt-1 text-[14.5px] leading-relaxed text-[#F4F0E8]">
                    {cleanRef(o.youSay)}
                  </p>
                </div>
              </GlassSurface>
            ))}

          {card.kind === "rules" && (
            <>
              <GlassSurface goldEdge className="p-4">
                <p className="font-mono-tech text-[10px] font-semibold tracking-[0.16em] text-[#C6A65F]">
                  CLOSING TEST
                </p>
                <p className="mt-1.5 font-serif text-[18px] italic leading-snug text-[#F4F0E8]">
                  {cleanRef(content.part8.closing)}
                </p>
              </GlassSurface>
              <ol className="space-y-2.5">
                {content.part8.rules.map((r, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 rounded-2xl border border-white/[0.10] bg-white/[0.04] px-4 py-3"
                  >
                    <span className="font-mono-tech text-[12px] font-semibold text-[#F2C45D]">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-[14.5px] leading-relaxed text-[#F4F0E8]">
                      {cleanRef(r)}
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}

          {card.kind === "stepPair" &&
            (card.stepIndices ?? []).map((si) => {
              const p1 = content.part1.steps[si];
              const p8 = content.part8.steps[si];
              if (!p1) return null;
              return (
                <GlassSurface key={si} goldEdge className="space-y-2.5 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[11px] font-semibold tracking-[0.16em] text-[#F2C45D]">
                      STEP {String(p1.n).padStart(2, "0")}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenStep(p1.n)}
                      className="text-[12px] font-medium text-[#C6A65F] underline underline-offset-4"
                    >
                      Open Step →
                    </button>
                  </div>
                  <p className="font-serif text-[19px] font-medium text-[#F4F0E8]">
                    {cleanRef(p1.do)}
                  </p>
                  {p8 && (
                    <p className="text-[14px] leading-relaxed text-[#D2D4DA]">
                      {cleanRef(p8)}
                    </p>
                  )}
                  <p className="border-t border-white/[0.08] pt-2 font-serif text-[15px] italic text-[#B9BAC0]">
                    “{cleanRef(p1.sounds)}”
                  </p>
                </GlassSurface>
              );
            })}
        </div>
      </div>
    );
  }

  return (
    <div className="playbook-scroll mobile-screen-enter min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8">
      <header className="pb-4 pt-5">
        <p className="font-mono-tech text-[11px] font-semibold tracking-[0.18em] text-[#C6A65F]">
          PART 8
        </p>
        <h1 className="mt-1.5 font-serif text-[32px] font-medium leading-[1.08] text-[#F4F0E8]">
          One-Page Reference
        </h1>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[#B9BAC0]">
          Quick reference cards linked to the 8 steps.
        </p>
      </header>

      {/* Layered tilted card stack with subtle gold wave glow underneath */}
      <div className="relative mx-auto my-2 max-w-[360px] pb-3 pt-3">
        <GoldWave className="pointer-events-none absolute -inset-x-5 bottom-2 h-[100px] opacity-90" />

        <div className="relative">
          {/* Background tilted offset surfaces */}
          <div
            aria-hidden="true"
            className="absolute inset-x-3 -bottom-2 top-3 rotate-[2.2deg] rounded-[22px] border border-white/[0.10] bg-[#101622]/75"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-1.5 -bottom-1 top-1.5 -rotate-[1.6deg] rounded-[22px] border border-[rgba(230,183,88,0.22)] bg-[#141B29]/85"
          />

          {/* Foremost slightly tilted card */}
          <button
            type="button"
            onClick={() => setOpenedCard(activeIndex)}
            className="relative z-10 block w-full -rotate-[1deg] overflow-hidden rounded-[22px] border border-[rgba(230,183,88,0.52)] bg-[linear-gradient(155deg,rgba(242,196,93,0.12),rgba(20,27,39,0.95)_42%,rgba(12,16,24,0.98))] p-6 text-left shadow-[0_20px_44px_rgba(0,0,0,0.5)] transition hover:rotate-0 active:scale-[0.985]"
          >
            <div className="flex items-start justify-between">
              <span className="font-mono-tech text-[14px] font-semibold tracking-[0.12em] text-[#FFD978]">
                {activeCard.code}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.14] bg-white/[0.04] text-[#C6A65F]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <rect x="5" y="4" width="14" height="16" rx="2" />
                  <path d="M9 8h6M9 12h6M9 16h4" strokeLinecap="round" />
                </svg>
              </span>
            </div>

            <h2 className="mt-5 whitespace-pre-line font-serif text-[27px] font-medium leading-[1.14] text-[#F4F0E8]">
              {activeCard.title}
            </h2>

            <div className="mt-5 flex items-center justify-between gap-3">
              <span className="text-[12.5px] text-[#B9BAC0]">{activeCard.subtitle}</span>
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#E8B74E,#FFD978)] text-[14px] font-semibold text-[#1A1408]"
              >
                →
              </span>
            </div>
          </button>
        </div>

        {/* Stack pagination dots */}
        <div className="relative z-10 mt-6 flex items-center justify-center gap-2">
          {REFERENCE_CARDS.map((c, i) => (
            <button
              key={c.code}
              type="button"
              aria-label={`Select ${c.code}`}
              onClick={() => setActiveIndex(i)}
              className={`h-2 rounded-full transition-all ${
                i === activeIndex ? "w-5 bg-[#FFD978]" : "w-2 bg-white/[0.24]"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Remaining Reference Sequence (S2–S8) */}
      <div className="mt-2 grid gap-2.5">
        {remainingCards.map(({ card, idx }) => (
          <button
            key={card.code}
            type="button"
            onClick={() => {
              setActiveIndex(idx);
              setOpenedCard(idx);
            }}
            className="flex min-h-[56px] w-full items-center gap-3.5 rounded-2xl border border-white/[0.11] bg-[#10151F]/85 px-4 py-3 text-left transition hover:border-[rgba(230,183,88,0.45)] active:scale-[0.99]"
          >
            <span className="font-mono-tech text-[13px] font-semibold text-[#F2C45D]">
              {card.code}
            </span>
            <span className="min-w-0 flex-1 font-serif text-[17.5px] text-[#F4F0E8]">
              {card.title.replace("\n", " ")}
            </span>
            <span aria-hidden="true" className="text-[18px] text-[#777E88]">
              ›
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
