"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { SEARCH_INDEX } from "@/lib/relationships";
import { PartIcon, SearchIcon } from "./PlaybookIcons";

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectResult: (id: string) => void;
}

type SearchFilter = "all" | "parts" | "calls" | "phrases" | "drills";

export default function SearchModal({ open, onClose, onSelectResult }: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SearchFilter>("all");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      const id = requestAnimationFrame(() => inputRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const byCategory = SEARCH_INDEX.filter((e) => {
      if (filter === "calls") return e.part === 6;
      if (filter === "phrases") return e.part === 4;
      if (filter === "drills") return e.part === 7;
      if (filter === "parts") return e.part !== 6 && e.part !== 4 && e.part !== 7;
      return true;
    });

    if (!q) {
      if (filter === "all") {
        return byCategory.filter(
          (e) =>
            e.id === "call11" ||
            e.id === "call1" ||
            e.id === "principle1" ||
            e.id === "recipeA" ||
            e.id === "cat1" ||
            e.id === "drillA" ||
            e.id === "part8",
        );
      }
      return byCategory.slice(0, 20);
    }
    return byCategory.filter((e) => e.searchText.includes(q)).slice(0, 30);
  }, [filter, query]);

  // Group hits by playbook part (primary mobile search presentation; the
  // same grouping reads well on desktop too).
  const groupedResults = useMemo(() => {
    const groups = new Map<number, typeof results>();
    for (const item of results) {
      const arr = groups.get(item.part) ?? [];
      arr.push(item);
      groups.set(item.part, arr);
    }
    return [...groups.entries()].sort((a, b) => a[0] - b[0]);
  }, [results]);
  const showGroups = query.trim().length > 0 && groupedResults.length > 1;

  if (!open) return null;

  const filters: { id: SearchFilter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "parts", label: "Parts" },
    { id: "calls", label: "Calls" },
    { id: "phrases", label: "Phrases" },
    { id: "drills", label: "Drills" },
  ];

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-3 pt-[max(1rem,6vh)] backdrop-blur-[3px] sm:px-4 sm:pt-[10vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Search Cold Calling Playbook"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="panel-enter flex max-h-[82dvh] w-full max-w-xl flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--line-strong)] bg-[var(--panel)] text-[var(--fg)] shadow-[var(--shadow-panel)] sm:max-h-[75vh]">
        <div className="flex items-center gap-3 border-b border-[var(--line)] bg-[var(--panel-elev)]/80 px-4 py-3">
          <SearchIcon size={17} className="shrink-0 text-[var(--gold)]" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 33 calls, principles, objection recipes, phrases..."
            aria-label="Search playbook"
            className="min-w-0 flex-1 bg-transparent text-[14.5px] text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex min-h-[44px] items-center rounded border border-[var(--line)] px-2.5 py-0.5 font-mono-tech text-[11px] text-[var(--muted)] transition hover:border-[var(--gold)] hover:text-[var(--fg)]"
          >
            ESC
          </button>
        </div>

        {/* Category Filter Pills */}
        <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[var(--line)]/60 bg-[var(--bg-2)]/70 px-3.5 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {filters.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`min-h-[32px] shrink-0 rounded-full border px-3 text-[12px] font-medium transition ${
                  active
                    ? "border-[var(--gold)] bg-[var(--gold)] text-[#141008]"
                    : "border-[var(--line)] bg-[var(--panel)] text-[var(--fg-secondary)] hover:border-[var(--gold)]/60 hover:text-[var(--fg)]"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="playbook-scroll min-h-0 flex-1 overflow-y-auto p-2">
          <p className="px-2.5 py-1.5 font-mono-tech text-[10px] font-semibold tracking-[0.16em] text-[var(--muted)]">
            {query.trim() || filter !== "all" ? `${results.length} RESULTS` : "QUICK JUMP"}
          </p>
          <div className="space-y-1">
            {(showGroups ? groupedResults : [[0, results] as const]).map(([part, items]) => (
              <React.Fragment key={`group-${part}`}>
                {showGroups && (
                  <p className="px-2.5 pb-1 pt-3 font-mono-tech text-[10px] font-semibold tracking-[0.16em] text-[var(--gold)]">
                    PART {part}
                  </p>
                )}
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectResult(item.id);
                      onClose();
                    }}
                    className="flex min-h-[52px] w-full items-start gap-3 rounded-lg border border-transparent px-3 py-2 text-left transition hover:border-[var(--line)] hover:bg-[var(--gold-soft)]"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--line)] bg-[var(--panel-elev)] text-[var(--gold)]">
                      <PartIcon part={item.part} size={14} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="font-mono-tech text-[10.5px] font-semibold text-[var(--gold)]">
                          {item.kindLabel}
                        </span>
                        {item.badge && (
                          <span className="rounded-full border border-[var(--line-strong)] px-1.5 py-px text-[9px] font-semibold text-[var(--fg-secondary)]">
                            {item.badge}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-[13.5px] font-medium text-[var(--fg)]">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block truncate text-[11.5px] text-[var(--muted)]">
                        {item.subtitle.replace(/\*\*|__|`/g, "")}
                      </span>
                    </span>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="mt-2 shrink-0 text-[var(--muted)]"
                      aria-hidden="true"
                    >
                      <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                ))}
              </React.Fragment>
            ))}
            {results.length === 0 && (
              <p className="px-3 py-6 text-center text-[13.5px] text-[var(--muted)]">
                No playbook entries match “{query}”.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
