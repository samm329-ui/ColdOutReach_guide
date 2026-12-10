"use client";

import React from "react";
import { content } from "@/lib/model";

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export default function HelpModal({ open, onClose }: HelpModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-[3px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="How to use Cold Calling Playbook"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="panel-enter flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[20px] border border-[var(--line-strong)] bg-[var(--panel)] text-[var(--fg)] shadow-[var(--shadow-panel)] sm:rounded-[var(--radius-lg)]">
        <header className="relative shrink-0 border-b border-[var(--line)] bg-[var(--panel-elev)]/70 px-6 pb-3.5 pt-4">
          <p className="font-mono-tech text-[10.5px] font-semibold tracking-[0.18em] text-[var(--gold)]">
            PLAYBOOK GUIDE
          </p>
          <h2 className="mt-1 font-serif text-[23px] font-semibold leading-tight">
            How to Use This Knowledge Canvas
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help"
            className="absolute right-4 top-3.5 flex h-10 w-10 items-center justify-center rounded-full text-[22px] text-[var(--fg-secondary)] hover:bg-[var(--gold-soft)] hover:text-[var(--fg)]"
          >
            ×
          </button>
        </header>

        <div className="playbook-scroll min-h-0 flex-1 overflow-y-auto px-6 py-5 [overscroll-behavior:contain]">
          <div className="grid gap-2.5 rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--bg)]/60 p-4 text-[13.5px] leading-relaxed md:hidden">
            <p>
              <strong className="text-[var(--gold)]">Navigate:</strong> Use the bottom bar (<strong className="text-[var(--fg)]">Explore</strong>, <strong className="text-[var(--fg)]">Parts</strong>, <strong className="text-[var(--fg)]">Practice</strong>, <strong className="text-[var(--fg)]">Library</strong>) or tap the search icon to jump to any principle, recipe, phrase, drill, or call.
            </p>
            <p>
              <strong className="text-[var(--gold)]">Practice &amp; Transcripts:</strong> Calls include a synchronized transcript player, analysis, and takeaways. Rejection drills reveal responses step by step.
            </p>
            <p>
              <strong className="text-[var(--gold)]">Source Distinction:</strong> <span className="font-semibold text-[var(--fg)]">Real Call</span> = Part 6 transcripts. <span className="font-semibold text-[var(--fg)]">NEW PRACTICE TEXT</span> = Part 7 rejection drills. <span className="font-semibold text-[var(--fg)]">Document Text</span> = Parts 1–5 &amp; 8.
            </p>
          </div>
          <div className="hidden gap-2.5 rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--bg)]/60 p-4 text-[13.5px] leading-relaxed md:grid">
            <p>
              <strong className="text-[var(--gold)]">Navigate:</strong> Use the left sidebar to jump to any of the 8 Parts, or switch views with <strong className="text-[var(--fg)]">Fit View</strong>, <strong className="text-[var(--fg)]">Region View</strong>, <strong className="text-[var(--fg)]">Connections</strong>, and <strong className="text-[var(--fg)]">Drills</strong>.
            </p>
            <p>
              <strong className="text-[var(--gold)]">Canvas Controls:</strong> Drag empty canvas to pan, scroll wheel or pinch to zoom, <kbd className="rounded border border-[var(--line)] px-1 font-mono-tech text-[11px]">⌘K</kbd> to search, <kbd className="rounded border border-[var(--line)] px-1 font-mono-tech text-[11px]">0</kbd> to Fit View, <kbd className="rounded border border-[var(--line)] px-1 font-mono-tech text-[11px]">Esc</kbd> to close panels.
            </p>
            <p>
              <strong className="text-[var(--gold)]">Source Distinction:</strong> <span className="font-semibold text-[var(--fg)]">Real Call</span> = verbatim Part 6 transcripts. <span className="font-semibold text-[var(--fg)]">NEW PRACTICE TEXT</span> = Part 7 rejection drills. <span className="font-semibold text-[var(--fg)]">Document Text</span> = Parts 1–5 &amp; 8.
            </p>
          </div>

          <h3 className="mt-6 font-serif text-[19px] font-semibold text-[var(--fg)]">
            {content.frontMatter.tagline}
          </h3>
          <p className="mt-2 text-[14px] leading-relaxed text-[var(--fg-secondary)]">
            {content.frontMatter.builtFrom.replace(/^[*]|[*]$/g, "")}
          </p>

          <h3 className="mt-5 font-serif text-[18px] font-semibold text-[var(--fg)]">
            {content.frontMatter.howToUseHeading}
          </h3>
          <p className="mt-2 text-[14px] leading-relaxed text-[var(--fg-secondary)]">
            {content.frontMatter.howToUseIntro}
          </p>

          <h3 className="mt-5 font-serif text-[18px] font-semibold text-[var(--fg)]">
            What&apos;s Inside
          </h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-[var(--fg)]">
            {content.frontMatter.whatsInside.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>

          <h3 className="mt-5 font-serif text-[18px] font-semibold text-[var(--fg)]">
            How to Practise with the Call Library
          </h3>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[14px] leading-relaxed text-[var(--fg)]">
            {content.frontMatter.howToPractise.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ol>

          <h3 className="mt-5 font-serif text-[18px] font-semibold text-[var(--fg)]">
            Editorial Note
          </h3>
          <p className="mt-2 text-[14px] leading-relaxed text-[var(--fg-secondary)]">
            {content.frontMatter.editorialNote}
          </p>
        </div>
      </div>
    </div>
  );
}
