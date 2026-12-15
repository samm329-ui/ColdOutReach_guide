"use client";

import React from "react";
import { SearchIcon } from "../PlaybookIcons";

export type MobileHeaderVariant =
  | { kind: "menu" }
  | { kind: "back" }
  | {
      kind: "reader";
      bookmarked: boolean;
      onToggleBookmark: () => void;
      onShare: () => void;
    }
  | {
      kind: "call";
      callLabel: string;
      onOverflow: () => void;
    };

interface MobileHeaderProps {
  variant: MobileHeaderVariant;
  onMenu: () => void;
  onBack: () => void;
  onHome: () => void;
  onSearch: () => void;
}

function Wordmark({ onHome }: { onHome: () => void }) {
  return (
    <button
      type="button"
      onClick={onHome}
      aria-label="Cold Calling Playbook — home"
      className="min-w-0 px-2 py-2.5 text-center transition active:opacity-75"
    >
      <span className="block font-serif text-[13px] font-semibold uppercase leading-[1.14] tracking-[0.11em] text-[#F4F0E8]">
        Cold Calling
        <br />
        Playbook
      </span>
    </button>
  );
}

export default function MobileHeader({
  variant,
  onMenu,
  onBack,
  onHome,
  onSearch,
}: MobileHeaderProps) {
  const isMenu = variant.kind === "menu";

  return (
    <header className="relative z-20 shrink-0 border-b border-white/[0.07] bg-[#080B10]/85 px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-xl">
      <div className="flex min-h-[48px] items-center justify-between gap-2">
        {isMenu ? (
          <button
            type="button"
            onClick={onMenu}
            aria-label="Open menu"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#F4F0E8] transition hover:bg-white/[0.05] active:scale-95"
          >
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#F4F0E8] transition hover:bg-white/[0.05] active:scale-95"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
          </button>
        )}

        {variant.kind === "call" ? (
          <p className="min-w-0 flex-1 truncate font-serif text-[17px] font-medium text-[#F4F0E8]">
            {variant.callLabel}
          </p>
        ) : variant.kind === "reader" ? (
          <div className="flex-1" aria-hidden="true" />
        ) : (
          <Wordmark onHome={onHome} />
        )}

        {variant.kind === "reader" ? (
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={variant.onShare}
              aria-label="Share principle"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#F4F0E8] transition hover:bg-white/[0.05] active:scale-95"
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" />
                <path d="M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
              </svg>
            </button>
            <button
              type="button"
              onClick={variant.onToggleBookmark}
              aria-label={variant.bookmarked ? "Remove bookmark" : "Bookmark principle"}
              aria-pressed={variant.bookmarked}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition hover:bg-white/[0.05] active:scale-95 ${
                variant.bookmarked ? "text-[#FFD978]" : "text-[#F4F0E8]"
              }`}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill={variant.bookmarked ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6.5 3.5h11V20l-5.5-3.8-5.5 3.8z" />
              </svg>
            </button>
          </div>
        ) : variant.kind === "call" ? (
          <button
            type="button"
            onClick={variant.onOverflow}
            aria-label="Call options"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#F4F0E8] transition hover:bg-white/[0.05] active:scale-95"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="5.5" cy="12" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="18.5" cy="12" r="1.5" />
            </svg>
          </button>
        ) : (
          <button
            type="button"
            onClick={onSearch}
            aria-label="Search playbook"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#F4F0E8] transition hover:bg-white/[0.05] active:scale-95"
          >
            <SearchIcon size={19} />
          </button>
        )}
      </div>
    </header>
  );
}
