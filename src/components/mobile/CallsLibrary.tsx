"use client";

import React, { useMemo, useState } from "react";
import { content, unescapeText, type CallItem } from "@/lib/model";
import { GRAPH } from "@/lib/relationships";
import { SearchIcon } from "../PlaybookIcons";

export type CallCategoryFilter = "all" | "opener" | "objection" | "close" | "saved";

/** Derive genuine category tags for a call from GRAPH relationships and call text. */
export function callCategoriesFor(call: CallItem): ("opener" | "objection" | "close" | "discovery")[] {
  const tags: ("opener" | "objection" | "close" | "discovery")[] = [];
  const cats = GRAPH.callToCategories.get(call.num) ?? [];
  const recipes = GRAPH.callToRecipes.get(call.num) ?? [];
  const text = `${call.title} ${call.useItWhen}`.toLowerCase();
  const end = call.endState.toLowerCase();

  if (
    cats.includes(1) ||
    cats.includes(2) ||
    /opener|60-second|two-minute|pattern interrupt|demonstration|time promise/.test(text)
  ) {
    tags.push("opener");
  }
  if (
    recipes.length > 0 ||
    /objection|busy|no time|agency|sceptic|reject|frozen|confused|defend|already/.test(text)
  ) {
    tags.push("objection");
  }
  if (cats.includes(3) || cats.includes(4) || /discover|diagnose|qualify|analogy/.test(text)) {
    tags.push("discovery");
  }
  if (
    cats.includes(5) ||
    /meeting|google meet|zoom|invoice|payment|qr code|calendar invite/.test(end)
  ) {
    tags.push("close");
  }
  if (tags.length === 0) tags.push("discovery");
  return tags;
}

function formatTagLabel(tag: "opener" | "objection" | "close" | "discovery"): string {
  switch (tag) {
    case "opener":
      return "Opener";
    case "objection":
      return "Objection";
    case "close":
      return "Close";
    case "discovery":
      return "Discovery";
  }
}

/** Subtle per-call abstract thumbnail motif (no generic photos). */
function CallThumb({ num }: { num: number }) {
  const variant = num % 3;
  return (
    <span
      aria-hidden="true"
      className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/[0.10] bg-[#10151F]"
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id={`ct-${variant}`} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(22,32,52,0.7)" />
            <stop offset="55%" stopColor="rgba(242,196,93,0.18)" />
            <stop offset="100%" stopColor="rgba(255,217,120,0.42)" />
          </linearGradient>
        </defs>
        {variant === 0 && (
          <>
            <path d="M 0 48 C 16 26, 28 16, 48 0 L 48 22 C 32 30, 22 38, 14 48 Z" fill={`url(#ct-${variant})`} />
            <path d="M 4 48 C 18 28, 30 18, 48 4" fill="none" stroke="rgba(255,217,120,0.45)" strokeWidth="0.9" />
          </>
        )}
        {variant === 1 && (
          <>
            <polygon points="18,0 48,0 48,28 10,48 0,48" fill={`url(#ct-${variant})`} />
            <path d="M 24 0 L 8 48" fill="none" stroke="rgba(255,217,120,0.38)" strokeWidth="0.9" />
          </>
        )}
        {variant === 2 && (
          <>
            <circle cx="38" cy="10" r="24" fill={`url(#ct-${variant})`} opacity="0.7" />
            <path d="M 0 34 Q 24 22 48 6" fill="none" stroke="rgba(255,217,120,0.4)" strokeWidth="0.9" />
          </>
        )}
      </svg>
    </span>
  );
}

interface CallsLibraryProps {
  bookmarks: string[];
  onOpenCall: (num: number) => void;
  onOpenReference: () => void;
}

export default function CallsLibrary({
  bookmarks,
  onOpenCall,
  onOpenReference,
}: CallsLibraryProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<CallCategoryFilter>("all");
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  const callsWithTags = useMemo(
    () =>
      content.part6.calls.map((c) => ({
        call: c,
        tags: callCategoriesFor(c),
        bookmarked: bookmarks.includes(`call${c.num}`),
      })),
    [bookmarks],
  );

  const counts = useMemo(() => {
    let opener = 0;
    let objection = 0;
    let close = 0;
    let saved = 0;
    for (const item of callsWithTags) {
      if (item.tags.includes("opener")) opener++;
      if (item.tags.includes("objection")) objection++;
      if (item.tags.includes("close")) close++;
      if (item.bookmarked) saved++;
    }
    return { all: callsWithTags.length, opener, objection, close, saved };
  }, [callsWithTags]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return callsWithTags.filter(({ call, tags, bookmarked }) => {
      if (showSavedOnly && !bookmarked) return false;
      if (filter === "opener" && !tags.includes("opener")) return false;
      if (filter === "objection" && !tags.includes("objection")) return false;
      if (filter === "close" && !tags.includes("close")) return false;
      if (filter === "saved" && !bookmarked) return false;
      if (!q) return true;
      const code = `c${String(call.num).padStart(2, "0")}`;
      const body = call.blocks.map((b) => b.paras.join(" ")).join(" ").toLowerCase();
      return (
        code.includes(q) ||
        call.title.toLowerCase().includes(q) ||
        call.useItWhen.toLowerCase().includes(q) ||
        call.endState.toLowerCase().includes(q) ||
        body.includes(q)
      );
    });
  }, [callsWithTags, filter, query, showSavedOnly]);

  const chips: { id: CallCategoryFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: counts.all },
    { id: "opener", label: "Opener", count: counts.opener },
    { id: "objection", label: "Objection", count: counts.objection },
    { id: "close", label: "Close", count: counts.close },
  ];

  const WAVE_BARS = [10, 18, 28, 16, 36, 22, 42, 26, 34, 18, 24, 14, 10];

  return (
    <div className="playbook-scroll mobile-screen-enter min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8">
      {/* Page Intro + Decorative Gold Audio Waveform */}
      <header className="relative overflow-hidden pb-4 pt-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-2 top-3 flex items-center gap-[3px] opacity-80"
        >
          <div
            className="pointer-events-none absolute -inset-6 rounded-full"
            style={{
              background: "radial-gradient(circle, rgba(242,196,93,0.22), transparent 68%)",
            }}
          />
          {WAVE_BARS.map((h, i) => (
            <span
              key={i}
              className="relative w-[2.5px] rounded-full bg-[linear-gradient(180deg,#FFD978,rgba(201,154,61,0.35))]"
              style={{ height: `${h}px` }}
            />
          ))}
        </div>

        <p className="relative font-mono-tech text-[11px] font-semibold tracking-[0.18em] text-[#C6A65F]">
          PART 6
        </p>
        <h1 className="relative mt-1.5 font-serif text-[32px] font-medium leading-[1.08] text-[#F4F0E8]">
          33 Real Cold Calls
        </h1>
        <p className="relative mt-1.5 text-[14px] leading-relaxed text-[#B9BAC0]">
          Real conversations, analysis and takeaways.
        </p>
      </header>

      {/* Search + Filter control */}
      <div className="flex items-center gap-2">
        <div className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3.5 focus-within:border-[rgba(230,183,88,0.65)]">
          <SearchIcon size={16} className="shrink-0 text-[#B9BAC0]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search calls..."
            aria-label="Search 33 real cold calls"
            className="min-w-0 flex-1 bg-transparent text-[14px] text-[#F4F0E8] placeholder:text-[#777E88] focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowSavedOnly((s) => !s)}
          aria-pressed={showSavedOnly}
          aria-label={showSavedOnly ? "Show all calls" : "Filter saved calls"}
          title={showSavedOnly ? "Showing saved calls" : "Filter saved calls"}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition active:scale-95 ${
            showSavedOnly
              ? "border-[rgba(230,183,88,0.75)] bg-[rgba(242,196,93,0.16)] text-[#FFD978]"
              : "border-white/[0.12] bg-white/[0.04] text-[#B9BAC0]"
          }`}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
            <path d="M4 7h16M7 12h10M10 17h4" />
          </svg>
        </button>
      </div>

      {/* Category Filters */}
      <div
        className="mt-3.5 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="group"
        aria-label="Filter calls by stage"
      >
        {chips.map((c) => {
          const active = filter === c.id && !showSavedOnly;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setShowSavedOnly(false);
                setFilter(c.id);
              }}
              className={`flex min-h-[36px] shrink-0 items-center rounded-full px-3 text-[12px] font-medium transition active:scale-[0.97] min-[390px]:px-3.5 min-[390px]:text-[12.5px] ${
                active
                  ? "bg-[linear-gradient(90deg,#E8B74E,#FFD978)] font-semibold text-[#1A1408] shadow-[0_4px_14px_rgba(242,196,93,0.22)]"
                  : "border border-white/[0.12] bg-white/[0.04] text-[#B9BAC0]"
              }`}
            >
              {c.label} {c.count}
            </button>
          );
        })}
      </div>

      {/* Quick link to One-Page Reference (Part 8) */}
      <div className="mt-3 flex items-center justify-between text-[12px]">
        <span className="font-mono-tech text-[10.5px] tracking-[0.14em] text-[#777E88]">
          {filtered.length} {filtered.length === 1 ? "CALL" : "CALLS"}
          {showSavedOnly ? " · SAVED" : ""}
        </span>
        <button
          type="button"
          onClick={onOpenReference}
          className="font-medium text-[#C6A65F] underline decoration-[#C6A65F]/40 underline-offset-4 transition hover:text-[#FFD978]"
        >
          One-Page Reference →
        </button>
      </div>

      {/* Call List */}
      <div className="mt-3 grid gap-2.5">
        {filtered.map(({ call, tags, bookmarked }) => {
          const code = `C${String(call.num).padStart(2, "0")}`;
          const tagSummary = tags.slice(0, 2).map(formatTagLabel).join(", ");
          return (
            <button
              key={call.num}
              type="button"
              onClick={() => onOpenCall(call.num)}
              aria-label={`${code}: ${unescapeText(call.title)} — ${call.segmentLines} lines`}
              className="flex min-h-[72px] w-full items-center gap-3 rounded-2xl border border-white/[0.11] bg-[linear-gradient(155deg,rgba(24,30,42,0.88),rgba(13,17,25,0.94))] px-3.5 py-3 text-left transition hover:border-[rgba(230,183,88,0.45)] active:scale-[0.99]"
            >
              <CallThumb num={call.num} />
              <span className="min-w-0 flex-1">
                <span className="flex items-start gap-1.5">
                  <span className="mt-0.5 shrink-0 font-mono-tech text-[12px] font-semibold text-[#F2C45D]">
                    {code}
                  </span>
                  <span className="text-[#777E88]" aria-hidden="true">
                    —
                  </span>
                  <span className="font-serif text-[16.5px] font-medium leading-snug text-[#F4F0E8]">
                    {unescapeText(call.title)}
                  </span>
                </span>
                <span className="mt-1 flex items-center gap-1.5 text-[11.5px] text-[#777E88]">
                  <span>
                    {call.segmentLines} lines · {tagSummary}
                  </span>
                  {bookmarked && (
                    <span className="text-[#FFD978]" aria-label="Bookmarked">
                      · ★ Saved
                    </span>
                  )}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[rgba(230,183,88,0.5)] bg-[#141A23] text-[#F2C45D]"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.5v13l11-6.5z" />
                </svg>
              </span>
            </button>
          );
        })}
        {filtered.length === 0 && (
          <p className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-8 text-center text-[14px] text-[#777E88]">
            {showSavedOnly
              ? "No saved calls yet. Bookmark a call to find it here."
              : "No calls match your search."}
          </p>
        )}
      </div>
    </div>
  );
}
