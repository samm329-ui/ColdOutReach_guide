"use client";

import React from "react";
import { SECTION_LAYOUTS, type ViewMode } from "@/lib/geometry";
import { PartIcon } from "./PlaybookIcons";

interface SidebarProps {
  activePart: number | null; // null or 0 when overview
  viewMode: ViewMode;
  onSelectOverview: () => void;
  onSelectPart: (part: number) => void;
  tabletOpen: boolean;
  onCloseTablet: () => void;
}

const PART_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export function SidebarContent({
  activePart,
  viewMode,
  onSelectOverview,
  onSelectPart,
}: Omit<SidebarProps, "tabletOpen" | "onCloseTablet">) {
  const isOverviewActive = viewMode === "fit" && activePart === null;

  return (
    <div className="flex h-full flex-col bg-[var(--bg-2)]/62 text-[var(--fg)] backdrop-blur-lg">
      {/* Application Identity */}
      <div className="reveal-item shrink-0 border-b border-[var(--line)] px-5 pb-4 pt-5">
        <button
          type="button"
          onClick={onSelectOverview}
          className="group block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)] rounded-md"
        >
          <span className="block font-serif text-[25px] font-semibold uppercase leading-[1.02] tracking-[0.04em] text-[var(--fg)] transition-colors group-hover:text-[var(--gold-bright)]">
            COLD CALLING
            <br />
            PLAYBOOK
          </span>
          <span className="mt-1.5 block font-serif text-[13px] italic leading-none text-[var(--gold)]">
            Objection-first call flow
          </span>
        </button>
      </div>

      {/* Navigation List */}
      <nav
        aria-label="Playbook sections"
        className="playbook-scroll min-h-0 flex-1 overflow-y-auto px-3 py-3.5 space-y-1.5"
      >
        {/* Overview */}
        <button
          type="button"
          onClick={onSelectOverview}
          aria-current={isOverviewActive ? "page" : undefined}
          style={{ animationDelay: "70ms" }}
          className={`reveal-item group relative flex min-h-[52px] w-full items-center gap-3 rounded-[10px] border px-3 py-2.5 text-left transition-all hover:translate-x-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)] ${
            isOverviewActive
              ? "border-transparent bg-[var(--panel-elev)] shadow-[0_2px_12px_rgba(0,0,0,0.25)]"
              : "border-transparent bg-[var(--panel)]/45 hover:bg-[var(--panel)]"
          }`}
        >
          {isOverviewActive && (
            <span
              aria-hidden="true"
              className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[var(--fg)]/70"
            />
          )}
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
              isOverviewActive
                ? "border-[var(--line-strong)] bg-[var(--gold-soft)] text-[var(--gold-bright)]"
                : "border-[var(--line)] bg-[var(--panel-elev)]/60 text-[var(--gold)]"
            }`}
          >
            <PartIcon part={0} size={17} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-semibold leading-tight text-[var(--fg)]">
              Overview
            </span>
            <span className="mt-0.5 block truncate text-[11px] leading-tight text-[var(--fg-secondary)]">
              Start with what they said
            </span>
          </span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className={`shrink-0 transition-transform ${
              isOverviewActive
                ? "text-[var(--gold-bright)] translate-x-0.5"
                : "text-[var(--muted)] group-hover:text-[var(--fg)]"
            }`}
            aria-hidden="true"
          >
            <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className="my-2 border-t border-[var(--line)]/50" />
        <p className="pb-label-sm px-2 pb-1.5 pt-1" style={{ color: "var(--muted)" }}>
          Playbook Parts
        </p>

        {/* Parts 1-8 */}
        <ul className="space-y-1.5">
          {PART_NUMBERS.map((p) => {
            const layout = SECTION_LAYOUTS[p];
            const isActive = activePart === p;
            return (
              <li key={p} className="reveal-item" style={{ animationDelay: `${120 + p * 55}ms` }}>
                <button
                  type="button"
                  onClick={() => onSelectPart(p)}
                  aria-current={isActive ? "page" : undefined}
                  className={`group relative flex min-h-[52px] w-full items-center gap-3 rounded-[10px] border px-3 py-2 text-left transition-all hover:translate-x-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)] ${
                    isActive
                      ? "border-transparent bg-[var(--panel-elev)] shadow-[0_2px_12px_rgba(0,0,0,0.25)]"
                      : "border-transparent hover:bg-[var(--fg)]/[0.04]"
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[var(--fg)]/70"
                    />
                  )}
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                      isActive
                        ? "bg-[var(--gold-soft)] text-[var(--gold-bright)]"
                        : "border border-[var(--line)] bg-[var(--panel-elev)]/70 text-[var(--gold-secondary)] group-hover:text-[var(--gold)]"
                    }`}
                  >
                    <PartIcon part={p} size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-1.5">
                      <span
                        className={`font-mono-tech text-[10px] font-semibold tracking-[0.16em] leading-tight ${
                          isActive ? "text-[var(--gold-bright)]" : "text-[var(--gold-secondary)]"
                        }`}
                      >
                        PART {p}
                      </span>
                      {p === 7 && (
                        <span className="rounded border border-[var(--gold)]/40 px-1 py-px text-[8.5px] font-semibold tracking-wider text-[var(--gold)]">
                          DRILLS
                        </span>
                      )}
                    </span>
                    <span
                      className={`mt-0.5 block truncate text-[12px] font-medium leading-tight ${
                        isActive ? "text-[var(--fg)]" : "text-[var(--fg-secondary)]"
                      }`}
                    >
                      {layout.shortTitle}
                    </span>
                    <span className="mt-0.5 block truncate text-[10.5px] leading-tight text-[var(--muted)]">
                      {layout.sidebarMeta}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

export default function Sidebar(props: SidebarProps) {
  const { tabletOpen, onCloseTablet, ...rest } = props;

  return (
    <>
      {/* Desktop persistent sidebar (lg+) */}
      <aside
        aria-label="Primary navigation"
        className="hidden lg:block w-[var(--sidebar-w)] shrink-0 border-r border-[rgba(241,239,233,0.05)] shadow-[12px_0_32px_rgba(0,0,0,0.3)] z-30 h-full"
      >
        <SidebarContent {...rest} />
      </aside>

      {/* Tablet collapsible drawer (md to lg) */}
      {tabletOpen && (
        <div className="fixed inset-0 z-50 hidden md:flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={onCloseTablet}
            aria-hidden="true"
          />
          <aside
            aria-label="Playbook navigation drawer"
            className="relative z-10 h-full w-[272px] border-r border-[rgba(241,239,233,0.05)] shadow-2xl"
          >
            <button
              type="button"
              onClick={onCloseTablet}
              aria-label="Close navigation"
              className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--panel)] text-[var(--fg)] hover:border-[var(--gold)]"
            >
              ×
            </button>
            <SidebarContent
              {...rest}
              onSelectOverview={() => {
                rest.onSelectOverview();
                onCloseTablet();
              }}
              onSelectPart={(p) => {
                rest.onSelectPart(p);
                onCloseTablet();
              }}
            />
          </aside>
        </div>
      )}
    </>
  );
}
