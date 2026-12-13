"use client";

import React from "react";
import { objectionStats } from "@/lib/objections";
import { HelpIcon, PartIcon, SearchIcon } from "./PlaybookIcons";

interface TopBarProps {
  onFitView: () => void;
  onOpenSearch: () => void;
  onOpenHelp: () => void;
  onToggleTabletNav: () => void;
  surface: "flow" | "map";
  onShowFlow: () => void;
  onShowMap: () => void;
}

export default function TopBar({
  onFitView,
  onOpenSearch,
  onOpenHelp,
  onToggleTabletNav,
  surface,
  onShowFlow,
  onShowMap,
}: TopBarProps) {
  return (
    <header className="reveal-item relative z-30 flex h-[var(--topbar-h)] shrink-0 items-center justify-between gap-3 border-b border-[rgba(241,239,233,0.05)] bg-[var(--bg-2)]/55 px-4 shadow-[0_6px_20px_rgba(0,0,0,0.12)] backdrop-blur-lg">
      {/* Tablet/Mobile brand & menu trigger (hidden on lg where sidebar holds identity) */}
      <div className="flex min-w-0 items-center gap-2 lg:hidden">
        <button
          type="button"
          onClick={onToggleTabletNav}
          aria-label="Open playbook navigation"
          className="hidden md:flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--panel)] text-[var(--fg)] transition hover:border-[var(--gold)]"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onFitView}
          className="flex min-w-0 items-center gap-2 text-left"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--panel)] text-[var(--gold)]">
            <PartIcon part={6} size={16} />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-serif text-[14px] font-semibold tracking-[0.04em] leading-tight text-[var(--fg)]">
              COLD CALLING PLAYBOOK
            </span>
            <span className="mt-0.5 block truncate font-serif text-[11px] italic leading-none text-[var(--gold)]">
              Objection-first call flow
            </span>
          </span>
        </button>
      </div>

      {/* Desktop spacer on left */}
      <div className="hidden lg:block w-12" aria-hidden="true" />

      {/* Centered summary pill */}
      <button
        type="button"
        onClick={onFitView}
        title={surface === "flow" ? "Back to the answer board" : "Reset to complete overview"}
        className="hidden lg:inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full border border-[var(--line-strong)] bg-[var(--panel)]/80 px-5 py-1.5 text-[11px] font-medium tracking-[0.22em] text-[var(--fg-secondary)] shadow-[inset_0_1px_0_rgba(213,166,90,0.12)] transition hover:border-[var(--gold)] hover:text-[var(--fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
      >
        {surface === "flow" ? (
          <>
            <span><span className="text-[var(--gold-bright)]">{objectionStats.objections}</span> OBJECTIONS</span>
            <span aria-hidden="true" className="text-[var(--gold)]">•</span>
            <span><span className="text-[var(--gold-bright)]">{objectionStats.recipes}</span> SCRIPTS</span>
            <span aria-hidden="true" className="text-[var(--gold)]">•</span>
            <span><span className="text-[var(--gold-bright)]">{objectionStats.calls}</span> CALLS</span>
          </>
        ) : (
          <>
            <span><span className="text-[var(--gold-bright)]">8</span> PARTS</span>
            <span aria-hidden="true" className="text-[var(--gold)]">•</span>
            <span><span className="text-[var(--gold-bright)]">33</span> CALLS</span>
            <span aria-hidden="true" className="text-[var(--gold)]">•</span>
            <span><span className="text-[var(--gold-bright)]">8</span> DRILLS</span>
          </>
        )}
      </button>

      {/* Right Action Controls */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <div
          className="hidden sm:flex items-center rounded-full border border-[var(--line)] bg-[var(--panel)]/70 p-0.5"
          role="group"
          aria-label="Switch between the answer board and the map"
        >
          <button
            type="button"
            onClick={onShowFlow}
            aria-pressed={surface === "flow"}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)] ${
              surface === "flow"
                ? "bg-[var(--accent)] text-white shadow-[1px_1px_0_rgba(15,118,110,0.2)]"
                : "text-[var(--fg-secondary)] hover:text-[var(--accent)]"
            }`}
          >
            Flow
          </button>
          <button
            type="button"
            onClick={onShowMap}
            aria-pressed={surface === "map"}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)] ${
              surface === "map"
                ? "bg-[var(--accent)] text-white shadow-[1px_1px_0_rgba(15,118,110,0.2)]"
                : "text-[var(--fg-secondary)] hover:text-[var(--accent)]"
            }`}
          >
            Map
          </button>
        </div>
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search playbook"
          className="flex h-9 min-w-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-[var(--line)] bg-[var(--panel)]/80 px-2.5 lg:px-3 text-[12.5px] font-medium text-[var(--fg-secondary)] transition hover:border-[var(--gold)] hover:text-[var(--fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
        >
          <SearchIcon size={14} className="shrink-0 text-[var(--gold)]" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden h-[18px] shrink-0 select-none items-center gap-1 overflow-hidden rounded border border-[var(--line)] bg-[var(--bg)]/60 px-1.5 font-mono-tech text-[10px] leading-none text-[var(--muted)] xl:inline-flex">
            <span aria-hidden="true" className="font-sans text-[11px] leading-none">
              ⌘
            </span>
            <span aria-hidden="true">K</span>
          </kbd>
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          aria-label="Help and guide"
          className="flex h-9 min-w-[40px] items-center justify-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--panel)]/80 px-2.5 lg:px-3 text-[12.5px] font-medium text-[var(--fg-secondary)] transition hover:border-[var(--gold)] hover:text-[var(--fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
        >
          <HelpIcon size={14} className="text-[var(--muted)]" />
          <span className="hidden lg:inline">Help</span>
        </button>
      </div>
    </header>
  );
}
