"use client";

import React from "react";
import { content } from "@/lib/model";
import type { ContinueEntry } from "@/lib/mobile-navigation";
import GoldWave from "./GoldWave";
import GlassSurface from "./GlassSurface";

export { GoldWave };

interface MobileHomeProps {
  continueEntry: ContinueEntry;
  onExplore: () => void;
  onObjections: () => void;
  onContinue: (entry: ContinueEntry) => void;
}

export default function MobileHome({
  continueEntry,
  onExplore,
  onObjections,
  onContinue,
}: MobileHomeProps) {
  const stats: { value: number; label: string }[] = [
    { value: 8, label: "Parts" },
    { value: content.part6.calls.length, label: "Real Calls" },
    { value: content.part7.drills.length, label: "Drills" },
  ];

  const pct = Math.max(0, Math.min(100, continueEntry.progress));

  return (
    <div className="playbook-scroll mobile-screen-enter min-h-0 flex-1 overflow-y-auto overscroll-contain">
      {/* Hero + Gold Wave + Stats + Primary CTA */}
      <section className="relative overflow-hidden px-5 pb-3 pt-6">
        <div className="relative z-10">
          <h1 className="font-serif text-[38px] font-medium leading-[1.04] tracking-[-0.01em] text-[#F4F0E8] min-[390px]:text-[41px]">
            Master the Art of
            <br />
            the Cold Call.
          </h1>
          <p className="mt-4 max-w-[31ch] text-[15px] leading-[1.52] text-[#B9BAC0]">
            A practical system of frameworks, real conversations, objection
            handling and deliberate practice.
          </p>
        </div>

        {/* Luminous gold wave sweeping between description and statistics */}
        <div className="relative -mx-5 -mt-1">
          <GoldWave className="pointer-events-none h-[78px] w-full" />
          {/* Statistics positioned cleanly below the main wave crest */}
          <div
            className="relative z-10 -mt-3 flex items-center px-5 pb-1"
            aria-label="Playbook at a glance"
          >
            {stats.map((s, i) => (
              <React.Fragment key={s.label}>
                {i > 0 && (
                  <span
                    aria-hidden="true"
                    className="mx-4 h-11 w-px shrink-0 bg-[var(--line-strong)] min-[390px]:mx-6"
                  />
                )}
                <div className="min-w-0 flex-1 text-center first:text-left">
                  <p className="font-serif text-[31px] font-medium leading-none text-[#F2C45D] min-[390px]:text-[33px]">
                    {s.value}
                  </p>
                  <p className="mt-1.5 text-[11.5px] font-medium tracking-[0.04em] text-[#E6E3DB]">
                    {s.label}
                  </p>
                </div>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Primary Action */}
        <button
          type="button"
          onClick={onExplore}
          className="relative z-10 mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(90deg,#E8B74E,#FFD978)] text-[15.5px] font-semibold text-[#1A1408] shadow-[0_8px_28px_rgba(242,196,93,0.24),inset_0_1px_0_rgba(255,255,255,0.4)] transition active:scale-[0.985]"
          aria-label="Explore the Playbook — browse all eight parts"
        >
          <span>Explore the Playbook</span>
          <span aria-hidden="true" className="text-[18px] leading-none">
            →
          </span>
        </button>
      </section>

      {/* One-tap objection answers — the same idea as the desktop flow board */}
      <section className="px-5 pb-1 pt-5" aria-label="Objection answers">
        <button
          type="button"
          onClick={onObjections}
          className="w-full text-left transition active:scale-[0.99]"
          aria-label="What did they just say? Open objection answers"
        >
          <span className="relative block overflow-hidden rounded-[18px_22px_20px_16px] border-[1.5px] border-[var(--line-strong)] bg-[var(--panel)] px-4 py-4 shadow-[3px_4px_0_var(--accent-subtle)]">
            <span className="flex items-center justify-between gap-2">
              <span className="pb-label-sm">LIVE CALL COMPANION</span>
              <span className="flex rotate-[2deg] items-center gap-1 rounded-full border border-[var(--accent)] bg-[var(--accent-subtle)] px-2 py-1 text-[var(--accent)]">
                <span className="font-serif text-[13px] font-semibold leading-none">
                  {content.part3.table.length}
                </span>
                <span className="font-mono-tech text-[8px] font-semibold uppercase tracking-[0.12em]">
                  answers
                </span>
              </span>
            </span>
            <span className="mt-1.5 block font-serif text-[24px] font-semibold leading-[1.08] text-[var(--fg)]">
              What did they just say?
            </span>
            <span className="font-hand mt-1 block text-[16px] leading-snug text-[var(--accent)]">
              Read their line. Copy your reply.
            </span>
          </span>
        </button>
      </section>

      {/* Continue Where You Left Off */}
      <section className="px-5 pb-7 pt-5" aria-label="Continue where you left off">
        <h2 className="font-serif text-[20px] font-medium leading-tight text-[#F4F0E8]">
          Continue Where You Left Off
        </h2>
        <button
          type="button"
          onClick={() => onContinue(continueEntry)}
          className="mt-3 block w-full text-left transition active:scale-[0.99]"
          aria-label={`Continue: ${continueEntry.kindLabel} — ${continueEntry.label} (${pct}% complete)`}
        >
          <GlassSurface className="flex items-center gap-3.5 px-4 py-3.5 shadow-[0_10px_28px_rgba(0,0,0,0.35)]">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[rgba(230,183,88,0.48)] bg-[#10151F] text-[#F2C45D] shadow-[0_0_14px_rgba(242,196,93,0.16)]">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5.5v13l11-6.5z" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-sans text-[13.5px] font-semibold leading-tight text-[#F4F0E8]">
                {continueEntry.kindLabel}
              </span>
              <span className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-[#B9BAC0]">
                {continueEntry.label}
              </span>
              <span className="mt-2 flex items-center gap-2.5">
                <span className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.12]">
                  <span
                    className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#C99A3D,#FFD978)] transition-[width] duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </span>
                <span className="font-mono-tech text-[11px] font-medium text-[#B9BAC0]">
                  {pct}%
                </span>
              </span>
            </span>
          </GlassSurface>
        </button>
      </section>
    </div>
  );
}
