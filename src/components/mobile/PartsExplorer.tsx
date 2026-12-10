"use client";

import React, { useState } from "react";
import { SECTION_LAYOUTS } from "@/lib/geometry";

type PartFilter = "all" | "frameworks" | "practice" | "reference";

const FILTER_PARTS: Record<PartFilter, number[]> = {
  all: [1, 2, 3, 4, 5, 6, 7, 8],
  frameworks: [1, 2, 3, 4, 5],
  practice: [7],
  reference: [6, 8],
};

const FILTERS: { id: PartFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "frameworks", label: "Frameworks" },
  { id: "practice", label: "Practice" },
  { id: "reference", label: "Reference" },
];

const PART_META: Record<number, { title: string; count: string }> = {
  1: { title: "Anatomy of a Cold Call", count: "8 steps" },
  2: { title: "Core Principles", count: "10 principles" },
  3: { title: "Objection & Rejection", count: "8 recipes" },
  4: { title: "Phrase Bank", count: "37 phrases" },
  5: { title: "Do's and Don'ts", count: "12 pairs" },
  6: { title: "Real Cold Calls", count: "33 calls" },
  7: { title: "Rejection Drills", count: "8 scenarios" },
  8: { title: "One-Page Reference", count: "8 quick cards" },
};

function PartCardIcon({ part }: { part: number }) {
  const props = {
    width: 21,
    height: 21,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "text-[#F2C45D]",
    "aria-hidden": true as const,
  };

  switch (part) {
    case 1:
      return (
        <svg {...props}>
          <path d="M5 7h14M5 12h11M5 17h7" />
        </svg>
      );
    case 2:
      return (
        <svg {...props}>
          <path d="M12 4l8.5 4.2L12 12.4 3.5 8.2z" />
          <path d="M3.5 12.2L12 16.4l8.5-4.2" />
          <path d="M3.5 16.2L12 20.4l8.5-4.2" />
        </svg>
      );
    case 3:
      return (
        <svg {...props}>
          <path d="M4.5 5.5A1.5 1.5 0 0 1 6 4h12a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 18 15.5H9.5l-5 4z" />
          <path d="M8.5 8.5h7M8.5 11.5h4.5" />
        </svg>
      );
    case 4:
      return (
        <svg {...props} fill="currentColor" stroke="none">
          <path d="M10 8.5c0-1.6-.9-2.8-2.4-3.3L6.8 6.4c.9.4 1.3 1 1.3 1.8H6.5V13H10V8.5zm7.5 0c0-1.6-.9-2.8-2.4-3.3l-.8 1.2c.9.4 1.3 1 1.3 1.8H14V13h3.5V8.5z" />
        </svg>
      );
    case 5:
      return (
        <svg {...props}>
          <path d="M5 12.5l4.2 4.2L19 7" />
        </svg>
      );
    case 6:
      return (
        <svg {...props}>
          <path d="M5 10v4M8.5 7v10M12 4.5v15M15.5 8v8M19 10.5v3" />
        </svg>
      );
    case 7:
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
        </svg>
      );
    case 8:
    default:
      return (
        <svg {...props}>
          <rect x="5" y="4" width="14" height="16" rx="2" />
          <path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5" />
        </svg>
      );
  }
}

/** Subtly distinct luminous surface & SVG light curve for each of the 8 parts. */
function PartLightTreatment({ part }: { part: number }) {
  switch (part) {
    case 1:
      return (
        <svg aria-hidden="true" viewBox="0 0 180 200" className="pointer-events-none absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id="p1-sheen" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(242,196,93,0)" />
              <stop offset="55%" stopColor="rgba(242,196,93,0.16)" />
              <stop offset="100%" stopColor="rgba(255,217,120,0.03)" />
            </linearGradient>
          </defs>
          <path d="M 10 200 C 55 125, 115 70, 185 20 L 185 85 C 125 118, 82 156, 48 200 Z" fill="url(#p1-sheen)" />
          <path d="M 18 200 C 66 130, 120 76, 184 28" fill="none" stroke="rgba(255,217,120,0.28)" strokeWidth="0.9" />
        </svg>
      );
    case 2:
      return (
        <svg aria-hidden="true" viewBox="0 0 180 200" className="pointer-events-none absolute inset-0 h-full w-full">
          <defs>
            <radialGradient id="p2-glow" cx="85%" cy="15%" r="65%">
              <stop offset="0%" stopColor="rgba(122,158,196,0.22)" />
              <stop offset="60%" stopColor="rgba(242,196,93,0.06)" />
              <stop offset="100%" stopColor="rgba(13,17,25,0)" />
            </radialGradient>
          </defs>
          <rect width="180" height="200" fill="url(#p2-glow)" />
          <path d="M 65 -5 C 102 35, 140 55, 188 64" fill="none" stroke="rgba(242,196,93,0.2)" strokeWidth="0.9" />
        </svg>
      );
    case 3:
      return (
        <svg aria-hidden="true" viewBox="0 0 180 200" className="pointer-events-none absolute inset-0 h-full w-full">
          <defs>
            <radialGradient id="p3-glow" cx="80%" cy="22%" r="60%">
              <stop offset="0%" stopColor="rgba(242,196,93,0.18)" />
              <stop offset="100%" stopColor="rgba(242,196,93,0)" />
            </radialGradient>
          </defs>
          <rect width="180" height="200" fill="url(#p3-glow)" />
          <path d="M 20 -5 C 88 26, 134 72, 186 118" fill="none" stroke="rgba(255,217,120,0.32)" strokeWidth="1.0" />
          <path d="M 48 -5 C 102 22, 144 62, 186 98" fill="none" stroke="rgba(242,196,93,0.16)" strokeWidth="0.7" />
        </svg>
      );
    case 4:
      return (
        <svg aria-hidden="true" viewBox="0 0 180 200" className="pointer-events-none absolute inset-0 h-full w-full">
          <defs>
            <radialGradient id="p4-glow" cx="85%" cy="88%" r="65%">
              <stop offset="0%" stopColor="rgba(201,154,61,0.18)" />
              <stop offset="55%" stopColor="rgba(35,52,78,0.18)" />
              <stop offset="100%" stopColor="rgba(13,17,25,0)" />
            </radialGradient>
          </defs>
          <rect width="180" height="200" fill="url(#p4-glow)" />
          <path d="M 90 205 C 122 162, 152 132, 186 112" fill="none" stroke="rgba(242,196,93,0.22)" strokeWidth="0.9" />
        </svg>
      );
    case 5:
      return (
        <svg aria-hidden="true" viewBox="0 0 180 200" className="pointer-events-none absolute inset-0 h-full w-full">
          <defs>
            <radialGradient id="p5-glow" cx="15%" cy="18%" r="70%">
              <stop offset="0%" stopColor="rgba(242,196,93,0.16)" />
              <stop offset="65%" stopColor="rgba(20,30,48,0.12)" />
              <stop offset="100%" stopColor="rgba(13,17,25,0)" />
            </radialGradient>
          </defs>
          <rect width="180" height="200" fill="url(#p5-glow)" />
          <path d="M -10 120 Q 75 95 186 15" fill="none" stroke="rgba(255,217,120,0.2)" strokeWidth="0.85" />
        </svg>
      );
    case 6:
      return (
        <svg aria-hidden="true" viewBox="0 0 180 200" className="pointer-events-none absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id="p6-beam" x1="1" y1="0" x2="0.15" y2="1">
              <stop offset="0%" stopColor="rgba(255,217,120,0.28)" />
              <stop offset="48%" stopColor="rgba(242,196,93,0.1)" />
              <stop offset="100%" stopColor="rgba(13,17,25,0)" />
            </linearGradient>
          </defs>
          <polygon points="80,0 180,0 180,105 28,200 0,200" fill="url(#p6-beam)" />
          <path d="M 105 -4 L 18 196" fill="none" stroke="rgba(255,217,120,0.24)" strokeWidth="0.9" />
        </svg>
      );
    case 7:
      return (
        <svg aria-hidden="true" viewBox="0 0 180 200" className="pointer-events-none absolute inset-0 h-full w-full">
          <defs>
            <radialGradient id="p7-glow" cx="85%" cy="80%" r="65%">
              <stop offset="0%" stopColor="rgba(242,196,93,0.18)" />
              <stop offset="100%" stopColor="rgba(13,17,25,0)" />
            </radialGradient>
          </defs>
          <rect width="180" height="200" fill="url(#p7-glow)" />
          <circle cx="152" cy="166" r="56" fill="none" stroke="rgba(242,196,93,0.18)" strokeWidth="0.9" />
          <circle cx="152" cy="166" r="34" fill="none" stroke="rgba(255,217,120,0.14)" strokeWidth="0.7" />
        </svg>
      );
    case 8:
    default:
      return (
        <svg aria-hidden="true" viewBox="0 0 180 200" className="pointer-events-none absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id="p8-edge" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="rgba(140,175,215,0.16)" />
              <stop offset="65%" stopColor="rgba(242,196,93,0.12)" />
              <stop offset="100%" stopColor="rgba(13,17,25,0)" />
            </linearGradient>
          </defs>
          <rect width="180" height="200" fill="url(#p8-edge)" />
          <path d="M -5 162 C 58 148, 122 118, 185 68" fill="none" stroke="rgba(255,217,120,0.22)" strokeWidth="0.9" />
        </svg>
      );
  }
}

interface PartsExplorerProps {
  onOpenPart: (part: number) => void;
}

export default function PartsExplorer({ onOpenPart }: PartsExplorerProps) {
  const [filter, setFilter] = useState<PartFilter>("all");
  const parts = FILTER_PARTS[filter];
  const leftParts = parts.filter((_, idx) => idx % 2 === 0);
  const rightParts = parts.filter((_, idx) => idx % 2 === 1);

  const renderCard = (p: number) => {
    const meta = PART_META[p] ?? {
      title: SECTION_LAYOUTS[p].shortTitle,
      count: SECTION_LAYOUTS[p].sidebarMeta,
    };
    return (
      <button
        key={p}
        type="button"
        onClick={() => onOpenPart(p)}
        aria-label={`Part ${p}: ${meta.title} — ${meta.count}`}
        className="group relative flex min-h-[172px] w-full flex-col overflow-hidden rounded-[20px] border border-white/[0.11] bg-[linear-gradient(160deg,rgba(24,31,42,0.94),rgba(12,16,24,0.96))] p-4 text-left shadow-[0_12px_28px_rgba(0,0,0,0.34)] transition duration-200 hover:border-[rgba(230,183,88,0.45)] active:scale-[0.98]"
      >
        <PartLightTreatment part={p} />
        <span className="relative z-10">
          <PartCardIcon part={p} />
        </span>
        <span className="relative z-10 mt-3.5 block font-mono-tech text-[11px] font-semibold tracking-[0.16em] text-[#C6A65F]">
          {String(p).padStart(2, "0")}
        </span>
        <span className="relative z-10 mt-1 block font-serif text-[20px] font-medium leading-[1.16] text-[#F4F0E8]">
          {meta.title}
        </span>
        <span className="relative z-10 mt-auto block pt-3 text-[12px] font-medium text-[#B9BAC0]">
          {meta.count}
        </span>
      </button>
    );
  };

  return (
    <div className="playbook-scroll mobile-screen-enter min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8">
      <header className="pb-4 pt-5">
        <h1 className="font-serif text-[32px] font-medium leading-[1.1] text-[#F4F0E8]">
          Browse the Playbook
        </h1>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[#B9BAC0]">
          Explore all 8 parts of the cold calling system.
        </p>
      </header>

      {/* Category filters */}
      <div
        className="mb-5 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-[390px]:gap-2"
        role="group"
        aria-label="Filter parts"
      >
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(f.id)}
              className={`flex min-h-[36px] shrink-0 items-center rounded-full px-3 text-[12px] font-medium transition active:scale-[0.97] min-[390px]:min-h-[38px] min-[390px]:px-3.5 min-[390px]:text-[13px] ${
                active
                  ? "bg-[linear-gradient(90deg,#E8B74E,#FFD978)] font-semibold text-[#1A1408] shadow-[0_4px_16px_rgba(242,196,93,0.22)]"
                  : "border border-white/[0.12] bg-white/[0.04] text-[#B9BAC0] hover:border-white/[0.22]"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Asymmetric two-column editorial grid */}
      <div className="grid grid-cols-2 items-start gap-3.5">
        <div className="flex flex-col gap-3.5">{leftParts.map(renderCard)}</div>
        {rightParts.length > 0 && (
          <div className="flex flex-col gap-3.5 pt-4">{rightParts.map(renderCard)}</div>
        )}
      </div>
    </div>
  );
}
