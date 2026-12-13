"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  callTitle,
  getCallChat,
  objectionCards,
  objectionStats,
  objectionTags,
  rankCallsForSeeds,
  type ObjectionCardData,
} from "@/lib/objections";
import { SearchIcon } from "./PlaybookIcons";

interface CallFlowProps {
  onOpenNode: (id: string) => void;
  onOpenMap: () => void;
  onOpenSearch: () => void;
}

const SUGGESTIONS = ["busy", "email", "think about it", "agency", "rude"];

/** Precompute the best real-call preview for every card once, at module load. */
const CARD_EXTRAS = new Map(
  objectionCards.map((card) => {
    const seeds = [card.hear, ...card.keyLines];
    const ranked = rankCallsForSeeds(card.calls, seeds);
    const bestCall = ranked[0] ?? card.calls[0] ?? null;
    return [
      card.id,
      {
        ranked,
        bestCall,
        chat: bestCall ? getCallChat(bestCall, seeds) : [],
      },
    ];
  }),
);

function matchesCard(card: ObjectionCardData, query: string, tag: string): boolean {
  if (tag !== "All" && card.tag !== tag) return false;
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  return normalized
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => card.searchText.includes(token));
}

function filterCards(query: string, tag: string): ObjectionCardData[] {
  return objectionCards.filter((card) => matchesCard(card, query, tag));
}

function UnderlineDoodle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 14" fill="none" aria-hidden="true" className={className}>
      <path
        d="M4 9c42-6 72 4 112-1 34-4 66-5 140 1"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M18 12c50-4 92 1 150-1"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}

export default function CallFlow({ onOpenNode, onOpenMap, onOpenSearch }: CallFlowProps) {
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("All");
  const [openId, setOpenId] = useState<string | null>(objectionCards[0]?.id ?? null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRequestRef = useRef<string | null>(null);

  const cards = useMemo(() => filterCards(query, tag), [query, tag]);

  // "/" is the caller's shortcut to the answer box.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (typing) return;
      if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Bring a reply opened by the reader into view only when its transcript
  // would otherwise start below the fold. Opening a card near the top never
  // scrolls the title or search away.
  useEffect(() => {
    if (!openId || scrollRequestRef.current !== openId) return;
    scrollRequestRef.current = null;
    const element = document.getElementById(`${openId}-story`);
    const shell = element?.closest<HTMLElement>(".flow-shell");
    if (!element || !shell) return;
    const shellRect = shell.getBoundingClientRect();
    const storyRect = element.getBoundingClientRect();
    // Already visible: leave the header and search exactly where they are.
    if (storyRect.top <= shellRect.bottom - 140) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    shell.scrollTo({
      top: shell.scrollTop + (storyRect.top - shellRect.top) - 96,
      behavior: reduced ? "auto" : "smooth",
    });
  }, [openId]);

  function toggleCard(id: string) {
    const next = openId === id ? null : id;
    scrollRequestRef.current = next;
    setOpenId(next);
  }

  function applyQuery(next: string) {
    setQuery(next);
    const nextCards = filterCards(next, tag);
    if (openId && !nextCards.some((card) => card.id === openId)) setOpenId(null);
  }

  function applyTag(next: string) {
    setTag(next);
    const nextCards = filterCards(query, next);
    if (openId && !nextCards.some((card) => card.id === openId)) setOpenId(null);
  }

  function resetFilters() {
    setQuery("");
    setTag("All");
  }

  const shown = cards.length;
  const total = objectionStats.objections;

  return (
    <div className="flow-shell playbook-scroll relative h-full overflow-y-auto overscroll-contain">
      {/* Playful paper margin doodles */}
      <span aria-hidden="true" className="flow-doodle flow-doodle--one">✳</span>
      <span aria-hidden="true" className="flow-doodle flow-doodle--two">?</span>
      <span aria-hidden="true" className="flow-doodle flow-doodle--three">✦</span>

      <div className="relative mx-auto w-full max-w-[1120px] px-4 pb-24 pt-6 sm:px-6 lg:px-9 lg:pt-8">
        {/* ---------------- Header ---------------- */}
        <header className="relative">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="pb-eyebrow flex items-center gap-2">
                <span className="flow-live-dot" aria-hidden="true" />
                LIVE CALL COMPANION
              </p>
              <h1 className="relative mt-2 font-serif text-[34px] font-semibold leading-[1.03] tracking-[-0.01em] text-[var(--fg)] sm:text-[44px]">
                What did they
                <span className="flow-underline-wrap">
                  {" "}just say?
                  <UnderlineDoodle className="flow-title-underline" />
                </span>
              </h1>
              <p className="font-hand mt-2 max-w-[46ch] text-[19px] leading-snug text-[var(--accent)]">
                Read the line they said. Copy the line you say. No rings to decode.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button type="button" onClick={onOpenMap} className="flow-ghost-btn">
                <span aria-hidden="true">◎</span>
                Map view
              </button>
              <button type="button" onClick={onOpenSearch} className="flow-ghost-btn">
                <SearchIcon size={13} className="text-[var(--accent)]" />
                Everything
                <kbd className="flow-kbd">⌘K</kbd>
              </button>
            </div>
          </div>

          {/* ---------------- Search ---------------- */}
          <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
            <label className="flow-search group flex min-w-0 flex-1 items-center gap-3">
              <SearchIcon size={18} className="shrink-0 text-[var(--accent)]" />
              <span className="sr-only">Search what the prospect said</span>
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => applyQuery(event.target.value)}
                placeholder="Type what you heard — busy, send an email, need to think…"
                className="flow-search-input min-w-0 flex-1 bg-transparent text-[15px] text-[var(--fg)] outline-none placeholder:text-[var(--muted)]"
                autoComplete="off"
              />
              {query ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  aria-label="Clear search"
                  className="flow-clear"
                >
                  Clear
                </button>
              ) : (
                <kbd className="flow-kbd hidden sm:inline-flex">/</kbd>
              )}
            </label>

            <p
              role="status"
              aria-live="polite"
              className="font-hand shrink-0 text-[16px] text-[var(--fg-secondary)] lg:pl-1"
            >
              {shown} of {total} objections
              <span aria-hidden="true" className="mx-1.5 text-[var(--accent)]">·</span>
              {objectionStats.recipes} recipes
              <span aria-hidden="true" className="mx-1.5 text-[var(--accent)]">·</span>
              {objectionStats.calls} calls
            </p>
          </div>

          {/* ---------------- Filter stickers ---------------- */}
          <div className="mt-3.5 flex flex-wrap items-center gap-2" aria-label="Filter objections">
            <button
              type="button"
              onClick={() => applyTag("All")}
              aria-pressed={tag === "All"}
              className="flow-filter"
              data-active={tag === "All"}
            >
              All
            </button>
            {objectionTags.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => applyTag(item)}
                aria-pressed={tag === item}
                className="flow-filter"
                data-active={tag === item}
              >
                {item}
              </button>
            ))}
          </div>
        </header>

        {/* ---------------- Cards ---------------- */}
        {shown === 0 ? (
          <div className="flow-empty mt-7">
            <p className="font-marker text-[24px] text-[var(--fg)]">Nothing in the script for that.</p>
            <p className="font-hand mt-2 text-[18px] text-[var(--fg-secondary)]">
              Try a phrase closer to the call. The table only has the lines below.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => applyQuery(suggestion)}
                  className="flow-filter"
                  data-active={false}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ul className="flow-grid mt-6 grid list-none items-start gap-4" aria-label="Objection answers">
            {cards.map((card) => {
              const order = objectionCards.findIndex((item) => item.id === card.id) + 1;
              const extra = CARD_EXTRAS.get(card.id);
              const isOpen = openId === card.id;
              const bestCall = extra?.bestCall ?? null;
              const chat = extra?.chat ?? [];
              const alt = card.keyLines[1];

              return (
                <li key={card.id} className="min-w-0">
                  <article className="flow-card" data-open={isOpen}>
                    <span aria-hidden="true" className="flow-tape" />

                    <button
                      type="button"
                      onClick={() => toggleCard(card.id)}
                      aria-expanded={isOpen}
                      aria-controls={`${card.id}-story`}
                      className="flow-card-main"
                    >
                      <span className="flex items-center gap-2">
                        <span aria-hidden="true" className="flow-index">
                          {String(order).padStart(2, "0")}
                        </span>
                        <span className="flow-tag">{card.tag}</span>
                        <span aria-hidden="true" className="flow-expand">
                          {isOpen ? "–" : "+"}
                        </span>
                      </span>

                      <span className="mt-3 block">
                        <span className="flow-kicker">THEY SAY</span>
                        <span className="mt-1 block font-serif text-[21px] font-semibold leading-[1.18] text-[var(--fg)]">
                          {card.hear}
                        </span>
                      </span>

                      <span className="flow-say mt-3 block">
                        <span className="pb-label-sm">YOU SAY</span>
                        <span className="mt-1 block font-serif text-[19px] font-medium leading-[1.25] text-[var(--fg)]">
                          {card.keyLines[0]}
                        </span>
                      </span>
                    </button>

                    <div className="flow-card-foot">
                      {bestCall ? (
                        <button
                          type="button"
                          onClick={() => onOpenNode(`call${bestCall}`)}
                          className="flow-mini-link"
                          title={callTitle(bestCall)}
                        >
                          C{bestCall} · read it
                        </button>
                      ) : null}
                      {card.calls
                        .filter((num) => num !== bestCall)
                        .slice(0, 3)
                        .map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => onOpenNode(`call${num}`)}
                            className="flow-call-chip"
                            aria-label={`Open call ${num}`}
                          >
                            C{num}
                          </button>
                        ))}
                      {card.recipeCode ? (
                        <button
                          type="button"
                          onClick={() => onOpenNode(`recipe${card.recipeCode}`)}
                          className="flow-recipe-chip"
                        >
                          Recipe {card.recipeCode}
                        </button>
                      ) : null}
                    </div>

                    {isOpen ? (
                      <div id={`${card.id}-story`} className="flow-story">
                        <div className="flow-chat">
                          <div className="flow-chat-head">
                            <span className="pb-label-sm">REAL EXCHANGE · C{bestCall}</span>
                            <button
                              type="button"
                              onClick={() => bestCall && onOpenNode(`call${bestCall}`)}
                              className="flow-chat-open"
                            >
                              Full call →
                            </button>
                          </div>

                          {chat.map((line, index) => (
                            <div
                              key={`${card.id}-line-${index}`}
                              className="flow-turn"
                              data-who={line.isCaller ? "you" : "them"}
                            >
                              <span className="flow-turn-who">{line.speaker}</span>
                              <p>{line.text}</p>
                            </div>
                          ))}
                        </div>

                        <div className="flow-move">
                          <p className="pb-label-sm">
                            {card.recipeNext ? "THEN" : "WHY IT WORKS"}
                          </p>
                          {card.recipeNext ? (
                            <>
                              <p className="mt-1.5 font-serif text-[17px] font-medium leading-snug text-[var(--fg)]">
                                {card.recipeNext}
                              </p>
                              {alt ? (
                                <p className="font-hand mt-1.5 text-[16px] leading-snug text-[var(--accent)]">
                                  Another line: {alt}
                                </p>
                              ) : null}
                              <p className="mt-2.5 border-t border-dashed border-[var(--line)] pt-2.5 text-[12.5px] leading-relaxed text-[var(--fg-secondary)]">
                                <span className="font-semibold text-[var(--fg)]">Why it works: </span>
                                {card.do}
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--fg-secondary)]">
                                {card.do}
                              </p>
                              {alt ? (
                                <p className="font-hand mt-1.5 text-[16px] leading-snug text-[var(--accent)]">
                                  Another line: {alt}
                                </p>
                              ) : null}
                            </>
                          )}
                        </div>

                        <div className="flow-story-actions">
                          {bestCall ? (
                            <button
                              type="button"
                              onClick={() => onOpenNode(`call${bestCall}`)}
                              className="flow-solid-btn"
                            >
                              Open call C{bestCall}
                            </button>
                          ) : null}
                          {card.recipeCode ? (
                            <button
                              type="button"
                              onClick={() => onOpenNode(`recipe${card.recipeCode}`)}
                              className="flow-outline-btn"
                            >
                              Open the script
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenNode("refTable")}
                              className="flow-outline-btn"
                            >
                              Reference table
                            </button>
                          )}
                        </div>
                      </div>
                    ) : null}
                  </article>
                </li>
              );
            })}
          </ul>
        )}

        <p className="font-hand mt-8 text-center text-[16px] leading-snug text-[var(--muted)]">
          Every line here comes from a real call. Open one to read the whole conversation.
        </p>
      </div>
    </div>
  );
}
