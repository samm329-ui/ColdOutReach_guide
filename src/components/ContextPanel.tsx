"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  content,
  phraseSourceCalls,
  recipeCallNumbers,
  unescapeText,
  type MapNode,
} from "@/lib/model";
import { STAGE_SHORT_LABELS } from "@/lib/geometry";
import { getRelatedForNode } from "@/lib/relationships";
import {
  BoltIcon,
  CheckCircleIcon,
  ExitIcon,
  PartIcon,
  PersonIcon,
  SearchIcon,
  SpeakerIcon,
} from "./PlaybookIcons";

function mdToHtml(text: string): string {
  let t = unescapeText(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  t = t.replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-[var(--fg)]">$1</strong>');
  t = t.replace(/\*(.+?)\*/g, "<em>$1</em>");
  return t;
}

function Md({ text, className }: { text: string; className?: string }) {
  return <span className={className} dangerouslySetInnerHTML={{ __html: mdToHtml(text) }} />;
}

export function ExerciseMCQ({
  prompt,
  options,
  answer,
  source,
}: {
  prompt: string;
  options: string[];
  answer: number;
  source: string;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div className="pb-section mt-5">
      <p className="pb-label">CHECK UNDERSTANDING</p>
      <p className="mt-2 font-serif text-[17px] leading-snug text-[var(--fg)]">{prompt}</p>
      <div className="mt-3 grid gap-2">
        {options.map((opt, i) => {
          const state =
            picked === null ? "idle" : i === answer ? "correct" : i === picked ? "wrong" : "dim";
          return (
            <button
              key={i}
              type="button"
              aria-disabled={picked !== null}
              onClick={() => picked === null && setPicked(i)}
              data-state={state}
              className="pb-opt"
            >
              <span className="pb-opt-key">{String.fromCharCode(65 + i)}</span>
              <span>
                <Md text={opt} />
              </span>
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <p className="mt-3 text-[12.5px] leading-snug text-[var(--fg-secondary)]">
          {picked === answer ? "Correct. " : `Correct answer: ${String.fromCharCode(65 + answer)}. `}
          <span className="text-[var(--gold)]">Source: {source}</span>
        </p>
      )}
    </div>
  );
}

function StepOrderExercise() {
  const steps = content.part1.steps;
  const scrambled = [3, 1, 4, 2, 7, 5, 8, 6];
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState<null | boolean>(null);
  const byNum = (n: number) => steps.find((s) => s.n === n)!;
  const toggle = (n: number) => {
    setChecked(null);
    setPicked((p) => (p.includes(n) ? p.slice(0, p.indexOf(n)) : p.length < 8 ? [...p, n] : p));
  };
  return (
    <div className="pb-section mt-5">
      <p className="pb-label">SEQUENCE EXERCISE</p>
      <p className="mt-2 font-serif text-[17px] leading-snug text-[var(--fg)]">
        Put the 8 steps in the correct order.
      </p>
      <div className="mt-3 grid gap-2">
        {scrambled.map((n) => {
          const pos = picked.indexOf(n);
          return (
            <button
              key={n}
              type="button"
              onClick={() => toggle(n)}
              data-state={pos >= 0 ? "correct" : "idle"}
              className="pb-opt items-center"
            >
              <span className="pb-badge">{pos >= 0 ? pos + 1 : "·"}</span>
              <span>
                <Md text={byNum(n).do} />
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex items-center gap-2.5">
        <button
          type="button"
          disabled={picked.length !== 8}
          onClick={() => setChecked(picked.every((n, i) => n === i + 1))}
          className="pb-btn-gold"
        >
          Check order
        </button>
        <button
          type="button"
          onClick={() => {
            setPicked([]);
            setChecked(null);
          }}
          className="pb-btn"
        >
          Reset
        </button>
      </div>
      {checked !== null && (
        <p className="mt-3 text-[12.5px] text-[var(--fg-secondary)]">
          {checked ? "Correct sequence. " : "Not quite in order yet. "}
          <span className="text-[var(--gold)]">Source: Part 1 table, Steps 1–8</span>
        </p>
      )}
    </div>
  );
}

function CallChips({ nums, onOpenCall }: { nums: number[]; onOpenCall: (n: number) => void }) {
  if (!nums.length) return null;
  return (
    <div className="mt-5 border-t border-[var(--line)] pt-4">
      <p className="pb-label">
        LINKED REAL CALLS
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {nums.map((n) => (
          <button key={n} type="button" onClick={() => onOpenCall(n)} className="pb-chip">
            C{String(n).padStart(2, "0")}
          </button>
        ))}
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-[var(--line)] py-3.5 first:border-t-0">
      <p className="pb-label">{label}</p>
      <div className="mt-1.5 text-[14px] leading-relaxed text-[var(--fg)]">{children}</div>
    </div>
  );
}

function Part1Info({ onOpenNode }: { onOpenNode: (id: string) => void }) {
  const p1 = content.part1;
  return (
    <div>
      <Row label="THE 8 STAGES">
        <div className="grid grid-cols-2 gap-1.5">
          {p1.steps.map((s) => (
            <button
              key={s.n}
              type="button"
              onClick={() => onOpenNode(`step${s.n}`)}
              className="pb-row-btn items-center"
              style={{ minHeight: 40 }}
            >
              <span className="pb-badge">{s.n}</span>
              <span className="truncate font-medium text-[var(--fg)]">
                {STAGE_SHORT_LABELS[s.n - 1]}
              </span>
            </button>
          ))}
        </div>
      </Row>
      <Row label="INTRODUCTION">
        <Md text={p1.intro} />
      </Row>
      <Row label={p1.ruleHeading.toUpperCase()}>
        {p1.ruleParas.map((p, i) => (
          <p key={i} className="mb-2 last:mb-0">
            <Md text={p} />
          </p>
        ))}
      </Row>
      <Row label="OUTCOMES">
        <p className="font-semibold text-[var(--fg-secondary)]">{p1.outcomesHeading}</p>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[13.5px]">
          {p1.outcomes.map((o, i) => (
            <li key={i}>
              <Md text={o} />
            </li>
          ))}
        </ol>
        <p className="mt-3 text-[13.5px] italic text-[var(--fg-secondary)]">
          <Md text={p1.closingLine} />
        </p>
      </Row>
      <StepOrderExercise />
    </div>
  );
}

function Part6Info({ onOpenCall }: { onOpenCall: (n: number) => void }) {
  const [guess, setGuess] = useState<number | null>(null);
  const target = content.part6.calls[5];
  return (
    <div>
      {content.part6.intro.map((p, i) => (
        <p key={i} className="mb-3 text-[14px] leading-relaxed text-[var(--fg-secondary)]">
          <Md text={p} />
        </p>
      ))}
      <p className="mt-4 text-[10.5px] font-semibold tracking-[0.18em] text-[var(--gold)]">
        ALL 33 REAL CALLS
      </p>
      <div className="mt-2.5 grid grid-cols-5 gap-1.5 sm:grid-cols-6">
        {content.part6.calls.map((c) => (
          <button
            key={c.num}
            type="button"
            onClick={() => onOpenCall(c.num)}
            title={c.title}
            className="pb-chip w-full"
            style={{ minHeight: 38, borderRadius: 10 }}
          >
            C{String(c.num).padStart(2, "0")}
          </button>
        ))}
      </div>
      <div className="pb-section mt-5">
        <p className="pb-label">CALL IDENTIFICATION</p>
        <p className="mt-2 font-serif text-[17px] leading-snug text-[var(--fg)]">
          Which call ends with this end state?
        </p>
        <p className="pb-quote mt-2 text-[13.5px] italic text-[var(--fg-secondary)]">
          “{target.endState}”
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {[5, 6, 12].map((n) => (
            <button
              key={n}
              type="button"
              aria-disabled={guess !== null}
              onClick={() => guess === null && setGuess(n)}
              data-state={guess === null ? "idle" : n === 6 ? "correct" : "dim"}
              className="pb-opt w-auto"
              style={{ width: "auto", minWidth: 76, justifyContent: "center" }}
            >
              <span className="font-mono-tech text-[12.5px] font-semibold">
                C{String(n).padStart(2, "0")}
              </span>
            </button>
          ))}
        </div>
        {guess !== null && (
          <p className="mt-3 text-[12.5px] text-[var(--fg-secondary)]">
            {guess === 6 ? "Correct. " : "Correct answer: C06. "}
            <span className="text-[var(--gold)]">Source: Part 6, Call 6 end state</span>
          </p>
        )}
      </div>
    </div>
  );
}

function PhraseCard({
  categoryIndex,
  onOpenCall,
}: {
  categoryIndex: number;
  onOpenCall: (n: number) => void;
}) {
  const cat = content.part4.categories[categoryIndex];
  const [filter, setFilter] = useState("");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return cat.phrases
      .map((ph, i) => ({ ph, i }))
      .filter((item) => !q || unescapeText(item.ph).toLowerCase().includes(q));
  }, [cat.phrases, filter]);

  const copyPhrase = async (idx: number, text: string) => {
    try {
      await navigator.clipboard.writeText(unescapeText(text));
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx((c) => (c === idx ? null : c)), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div>
      <p className="pb-label mb-2.5">
        {cat.name} · {cat.phrases.length} phrases
      </p>
      <input
        type="search"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder={`Filter ${cat.name.toLowerCase()}...`}
        aria-label={`Filter phrases in ${cat.name}`}
        className="pb-input mb-3"
      />
      <div className="grid gap-2.5">
        {filtered.map(({ ph, i }) => {
          const sources = phraseSourceCalls(ph);
          const copied = copiedIdx === i;
          return (
            <div
              key={i}
              className="pb-phrase-block"
            >
              <p className="font-serif text-[16px] leading-snug text-[var(--fg)]">
                <Md text={ph} />
              </p>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11.5px] text-[var(--fg-secondary)]">
                  {sources.length > 0 ? (
                    <span>
                      Appears in{" "}
                      {sources.map((n, idx) => (
                        <React.Fragment key={n}>
                          {idx > 0 && ", "}
                          <button
                            type="button"
                            onClick={() => onOpenCall(n)}
                            className="font-mono-tech font-semibold text-[var(--gold-bright)] underline decoration-[var(--gold)]/40 hover:decoration-[var(--gold)]"
                          >
                            C{String(n).padStart(2, "0")}
                          </button>
                        </React.Fragment>
                      ))}
                    </span>
                  ) : (
                    "Playbook template"
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => copyPhrase(i, ph)}
                  className="pb-copy-btn"
                  aria-label={copied ? "Phrase copied" : "Copy phrase"}
                >
                  {copied ? (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 12.5l5 5L20 6.5" />
                    </svg>
                  ) : (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="9" y="9" width="12" height="12" rx="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                  )}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <p className="py-3 text-[13px] text-[var(--muted)]">No matching phrases in this category.</p>
        )}
      </div>
    </div>
  );
}

function DrillCard({ drillIndex }: { drillIndex: number }) {
  const drill = content.part7.drills[drillIndex];
  const [mode, setMode] = useState<"read" | "practice">("practice");
  const [revealed, setRevealed] = useState(1);
  const visible = mode === "read" ? drill.blocks : drill.blocks.slice(0, revealed);

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Drill mode">
        <button
          type="button"
          aria-pressed={mode === "practice"}
          onClick={() => {
            setMode("practice");
            setRevealed(1);
          }}
          className={mode === "practice" ? "pb-btn-gold" : "pb-btn"}
          style={{ borderRadius: 999 }}
        >
          Practice Mode
        </button>
        <button
          type="button"
          aria-pressed={mode === "read"}
          onClick={() => setMode("read")}
          className={mode === "read" ? "pb-btn-gold" : "pb-btn"}
          style={{ borderRadius: 999 }}
        >
          Read All
        </button>
      </div>

      <div className="mt-4 space-y-3">
        {visible.map((b, i) => {
          const isYou = b.label === "Caller";
          const isThey = /^If they say/i.test(b.label);
          return (
            <div
              key={i}
              className={
                isYou ? "pb-turn-you" : isThey ? "pb-turn-they" : "pb-card p-3.5"
              }
            >
              <p className={isYou ? "pb-turn-label-you" : isThey ? "pb-turn-label-they" : "pb-label-sm"}>
                {(isYou ? "YOU SAY" : b.label).toUpperCase()}
              </p>
              {b.paras.map((p, j) => (
                <p
                  key={j}
                  className={`mt-1.5 leading-relaxed ${
                    isThey
                      ? "text-[14px] text-[var(--fg-secondary)]"
                      : "text-[14.5px] text-[var(--fg)]"
                  }`}
                >
                  <Md text={p} />
                </p>
              ))}
            </div>
          );
        })}
      </div>

      {mode === "practice" && revealed < drill.blocks.length && (
        <button
          type="button"
          onClick={() => setRevealed((r) => Math.min(r + 1, drill.blocks.length))}
          className="pb-btn-gold mt-3 w-full"
        >
          Reveal Next Step ({revealed}/{drill.blocks.length})
        </button>
      )}
      {mode === "practice" && revealed >= drill.blocks.length && (
        <button
          type="button"
          onClick={() => setRevealed(1)}
          className="pb-btn mt-3 w-full"
        >
          Restart Practice Drill
        </button>
      )}
    </div>
  );
}

function RefTable({ onOpenCall }: { onOpenCall: (n: number) => void }) {
  const rows = content.part3.table;
  const cols = ["What you hear", "What to do", "Key line", "Call"];
  return (
    <div className="space-y-3">
      {rows.map((r, i) => {
        const callNums = recipeCallNumbers(r.calls);
        return (
          <div key={i} className="pb-card space-y-2.5 p-3.5">
            <div>
              <span className="pb-label-sm">{cols[0].toUpperCase()}</span>
              <p className="mt-1 font-serif text-[15.5px] leading-snug text-[var(--fg)]">
                <Md text={r.hear} />
              </p>
            </div>
            <div className="border-t border-[var(--line)] pt-2.5">
              <span className="pb-label-sm" style={{ color: "var(--muted)" }}>
                {cols[1].toUpperCase()}
              </span>
              <p className="mt-1 text-[13px] leading-snug text-[var(--fg-secondary)]">
                <Md text={r.do} />
              </p>
            </div>
            <div className="border-t border-[var(--line)] pt-2.5">
              <span className="pb-label-sm" style={{ color: "var(--muted)" }}>
                {cols[2].toUpperCase()}
              </span>
              <p className="pb-quote mt-1.5 text-[13px] italic leading-snug text-[var(--fg)]">
                <Md text={r.keyLine} />
              </p>
            </div>
            {callNums.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="pb-label-sm" style={{ color: "var(--muted)" }}>
                  CALLS:
                </span>
                {callNums.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onOpenCall(n)}
                    className="pb-chip-sm"
                  >
                    C{String(n).padStart(2, "0")}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function PartOverview({
  part,
  onOpenNode,
  onOpenCall,
}: {
  part: number;
  onOpenNode: (id: string) => void;
  onOpenCall: (n: number) => void;
}) {
  if (part === 1) return <Part1Info onOpenNode={onOpenNode} />;
  if (part === 2) {
    const quote = content.part2.principles[0].paras.join(" ").match(/"[^"]+"/)?.[0] ?? "";
    return (
      <div>
        <p className="text-[14px] leading-relaxed text-[var(--fg-secondary)]">
          <Md text={content.part2.intro} />
        </p>
        <div className="mt-4 grid gap-2">
          {content.part2.principles.map((pr) => (
            <button
              key={pr.n}
              type="button"
              onClick={() => onOpenNode(`principle${pr.n}`)}
              className="pb-row-btn"
            >
              <span className="pb-badge">{pr.n}</span>
              <span className="font-medium text-[var(--fg)]">
                <Md text={pr.title} />
              </span>
            </button>
          ))}
        </div>
        <ExerciseMCQ
          prompt={`Which principle uses this opening? ${quote}`}
          options={content.part2.principles.slice(0, 3).map((p) => p.title)}
          answer={0}
          source="Part 2, Principle 1"
        />
      </div>
    );
  }
  if (part === 3) {
    return (
      <div>
        <p className="text-[14px] leading-relaxed text-[var(--fg-secondary)]">
          <Md text={content.part3.intro} />
        </p>
        <p className="mt-5 text-[10.5px] font-semibold tracking-[0.18em] text-[var(--gold)]">
          8 RESPONSE RECIPES
        </p>
        <div className="mt-2.5 grid gap-2">
          {content.part3.recipes.map((r) => (
            <button
              key={r.code}
              type="button"
              onClick={() => onOpenNode(`recipe${r.code}`)}
              className="pb-row-btn"
            >
              <span className="pb-badge">{r.code}</span>
              <span className="font-medium text-[var(--fg)]">
                <Md text={r.title} />
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => onOpenNode("refTable")}
            className="pb-btn-gold w-full"
            style={{ justifyContent: "space-between" }}
          >
            <span>Open Reference Table (13 rows)</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
        <ExerciseMCQ
          prompt="The prospect says: “I'm busy right now.” What is the most appropriate next move?"
          options={[
            "Deliver the complete sales pitch now",
            "Respect the time, leave the reason, ask for a callback time",
            "Ask for a 30-minute meeting now",
            "End the conversation with no next step",
          ]}
          answer={1}
          source="Part 3, Recipe A, Steps 2–3"
        />
      </div>
    );
  }
  if (part === 4) {
    return (
      <div>
        <p className="text-[14px] leading-relaxed text-[var(--fg-secondary)]">
          <Md text={content.part4.intro} />
        </p>
        <div className="mt-4 grid gap-2">
          {content.part4.categories.map((c, i) => (
            <button
              key={c.name}
              type="button"
              onClick={() => onOpenNode(`cat${i + 1}`)}
              className="pb-row-btn items-center"
              aria-label={`${c.name}, ${c.phrases.length} phrases — open category`}
            >
              <span className="pb-badge">
                {[
                  <PersonIcon key="p" size={13} />,
                  <BoltIcon key="b" size={13} />,
                  <SearchIcon key="s" size={13} />,
                  <PartIcon key="v" part={2} size={13} />,
                  <CheckCircleIcon key="c" size={13} />,
                  <ExitIcon key="e" size={13} />,
                ][i] ?? i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-[var(--fg)]">
                  <Md text={c.name} />
                </span>
                <span className="block font-mono-tech text-[11px] text-[var(--muted)]">
                  {c.phrases.length} phrases
                </span>
              </span>
              <svg className="pb-chevron text-[var(--gold)]" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 5 7 7-7 7" />
              </svg>
            </button>
          ))}
        </div>
        <ExerciseMCQ
          prompt={`Which category contains this phrase? ${content.part4.categories[0].phrases[1]}`}
          options={content.part4.categories.slice(0, 4).map((c) => c.name)}
          answer={0}
          source="Part 4, Openers"
        />
      </div>
    );
  }
  if (part === 5) {
    return (
      <div>
        <Row label="NOTE ON BOLD OPENERS">
          <Md text={content.part5.note} />
        </Row>
        <Row label={content.part5.checkHeading.toUpperCase()}>
          <ol className="grid gap-2.5">
            {content.part5.checklist.map((c, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="pb-badge mt-0.5">{i + 1}</span>
                <span className="text-[13.5px] leading-relaxed">
                  <Md text={c} />
                </span>
              </li>
            ))}
          </ol>
        </Row>
        <Row label="12 DO / DON'T PAIRS">
          <div className="grid gap-2">
            {content.part5.pairs.map((pair, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onOpenNode(`pair${idx + 1}`)}
                className="pb-row-btn"
              >
                <span className="pb-badge">{idx + 1}</span>
                <span className="text-[var(--fg)]">
                  <Md text={pair.do} />
                </span>
              </button>
            ))}
          </div>
        </Row>
        <ExerciseMCQ
          prompt={`Which “Do” pairs with this “Don't”? ${content.part5.pairs[0].dont}`}
          options={content.part5.pairs.slice(0, 4).map((p) => p.do)}
          answer={0}
          source="Part 5 table, row 1"
        />
      </div>
    );
  }
  if (part === 6) return <Part6Info onOpenCall={onOpenCall} />;
  if (part === 7) {
    const goalOf = (di: number) => {
      const g = content.part7.drills[di].blocks.find((b) => b.label === "Goal");
      return (g?.paras.join(" ") ?? "").replace(/\*\*Goal:\*\*/, "").trim();
    };
    return (
      <div>
        <p className="text-[14px] leading-relaxed text-[var(--fg-secondary)]">
          <Md text={content.part7.intro} />
        </p>
        <div className="mt-4 grid gap-2">
          {content.part7.drills.map((d) => (
            <button
              key={d.code}
              type="button"
              onClick={() => onOpenNode(`drill${d.code}`)}
              className="pb-row-btn"
            >
              <span className="pb-badge">{d.code}</span>
              <span className="font-medium text-[var(--fg)]">
                <Md text={d.title} />
              </span>
            </button>
          ))}
        </div>
        <ExerciseMCQ
          prompt="Which goal belongs to Drill A?"
          options={[goalOf(0), goalOf(1), goalOf(2)]}
          answer={0}
          source="Part 7, Drill A"
        />
      </div>
    );
  }
  return null;
}

function eyebrowFor(node: MapNode): string {
  switch (node.kind) {
    case "step":
      return `PART 1 · STEP ${String(node.index).padStart(2, "0")}`;
    case "info1":
      return "PART 1 · RULES & OUTCOMES";
    case "principle":
      return `PART 2 · PRINCIPLE ${node.index}`;
    case "recipe":
      return `PART 3 · RECIPE ${node.id.replace("recipe", "")}`;
    case "refTable":
      return "PART 3 · REFERENCE TABLE";
    case "phraseCat":
      return `PART 4 · PHRASE BANK`;
    case "pair":
      return `PART 5 · PAIR ${node.index} OF 12`;
    case "notes5":
      return "PART 5 · DO'S & DON'TS";
    case "call":
      return `PART 6 · CALL ${String(node.index).padStart(2, "0")}`;
    case "callInfo":
      return "PART 6 · 33 REAL COLD CALLS";
    case "drill":
      return `PART 7 · DRILL ${node.id.replace("drill", "")}`;
    case "part8":
      return "PART 8 · ONE-PAGE REFERENCE";
    default:
      return `PART ${node.part}`;
  }
}

function titleFor(node: MapNode): string {
  switch (node.kind) {
    case "step": {
      const s = content.part1.steps.find((x) => x.n === node.index);
      return s ? unescapeText(s.do) : "";
    }
    case "info1":
      return `${content.part1.ruleHeading} · ${content.part1.outcomesHeading}`;
    case "principle":
      return unescapeText(content.part2.principles[node.index - 1]?.title ?? "");
    case "recipe":
      return unescapeText(content.part3.recipes[node.index - 1]?.title ?? "");
    case "refTable":
      return "Objection & Rejection Reference Table";
    case "phraseCat":
      return content.part4.categories[node.index - 1]?.name ?? "";
    case "pair":
      return `Comparison Pair ${node.index}`;
    case "notes5":
      return "Bold Openers & Pre-Dial Checklist";
    case "call":
      return content.part6.calls[node.index - 1]?.title ?? "";
    case "callInfo":
      return "33 Real Cold Calls Library";
    case "drill":
      return unescapeText(content.part7.drills[node.index - 1]?.title ?? "");
    case "part8":
      return "One-Page Reference";
    case "part": {
      const titles: Record<number, string> = {
        1: "Anatomy of a Cold Call",
        2: "Core Principles",
        3: "Objection & Rejection Playbook",
        4: "Phrase Bank",
        5: "Do's and Don'ts",
        6: "33 Real Cold Calls",
        7: "Rejection Drills",
        8: "One-Page Reference",
      };
      return titles[node.part] ?? node.label;
    }
    default:
      return node.label;
  }
}

function shortNodeTag(node: MapNode): string {
  if (node.kind === "call") return `C${String(node.index).padStart(2, "0")}`;
  if (node.kind === "step") return `Step ${node.index}`;
  if (node.kind === "principle") return `P${node.index}`;
  if (node.kind === "recipe") return `Recipe ${node.id.replace("recipe", "")}`;
  if (node.kind === "drill") return `Drill ${node.id.replace("drill", "")}`;
  if (node.kind === "pair") return `Pair ${node.index}`;
  if (node.kind === "phraseCat") return content.part4.categories[node.index - 1]?.name ?? "Category";
  return node.label;
}

export interface ContextPanelProps {
  node: MapNode;
  cycle: MapNode[];
  cycleIndex: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onOpenNode: (id: string) => void;
  onOpenCall: (num: number) => void;
  variant?: "desktop" | "mobile";
}

export default function ContextPanel({
  node,
  cycle,
  cycleIndex,
  onClose,
  onPrev,
  onNext,
  onOpenNode,
  onOpenCall,
  variant = "desktop",
}: ContextPanelProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const hasCycle = cycleIndex >= 0 && cycle.length > 1;
  const prevNode = hasCycle ? cycle[(cycleIndex - 1 + cycle.length) % cycle.length] : null;
  const nextNode = hasCycle ? cycle[(cycleIndex + 1) % cycle.length] : null;

  const isCall = node.kind === "call";
  const isDrill = node.kind === "drill" || node.part === 7;

  const primaryBadge = isCall
    ? "Real Call"
    : isDrill
      ? "NEW PRACTICE TEXT"
      : "Document Text";
  const secondaryBadge = isCall
    ? "Original Dialogue"
    : isDrill
      ? "Practice Scenario"
      : `Part ${node.part}`;

  const related = useMemo(() => getRelatedForNode(node.id), [node.id]);

  return (
    <article
      aria-label={`${eyebrowFor(node)} — ${titleFor(node)}`}
      style={
        variant === "desktop"
          ? {
              background:
                "radial-gradient(120% 60% at 85% 0%, rgba(86, 140, 190, 0.16), transparent 55%), linear-gradient(180deg, color-mix(in srgb, var(--panel-elev-navy) 68%, var(--panel-navy)), var(--panel-navy) 240px)",
              backdropFilter: "blur(14px) saturate(1.25)",
              WebkitBackdropFilter: "blur(14px) saturate(1.25)",
              boxShadow:
                "inset 0 1px 0 rgba(190, 215, 240, 0.08), 0 0 44px rgba(70, 110, 160, 0.07), var(--shadow-panel)",
            }
          : {
              background:
                "radial-gradient(120% 60% at 85% 0%, rgba(86, 140, 190, 0.16), transparent 55%), linear-gradient(180deg, color-mix(in srgb, var(--panel-elev-navy) 68%, var(--panel-navy)), var(--panel-navy) 240px)",
            }
      }
      className={`pb-panel-scope relative flex h-full flex-col overflow-hidden bg-[var(--panel)] text-[var(--fg)] ${
        variant === "desktop"
          ? "panel-enter rounded-[var(--radius-panel)] border border-[var(--panel-edge-cool)] shadow-[var(--shadow-panel)]"
          : "border-0"
      }`}
    >
      <div aria-hidden="true" className="panel-sheen" />
      <div aria-hidden="true" className="panel-flare" />
      {/* Header */}
      <header className="relative shrink-0 border-b border-[var(--line-neutral)] bg-[var(--panel-elev)]/45 px-6 pb-4 pt-5">
        <div className="flex items-start justify-between gap-3">
          <p className="pb-eyebrow">{eyebrowFor(node)}</p>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close contextual panel"
            className="-mr-1.5 -mt-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[20px] text-[var(--fg-secondary)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
          >
            ×
          </button>
        </div>

        <h2 className="pb-title mt-1.5">{titleFor(node)}</h2>

        {/* Badges + Pagination */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex h-[24px] items-center rounded-full bg-[var(--gold-light)] px-3 font-mono-tech text-[10px] font-bold tracking-[0.08em] text-[#1a1408]">
              {primaryBadge.toUpperCase()}
            </span>
            <span className="inline-flex h-[24px] items-center rounded-full border border-[var(--line-neutral-strong)] px-3 font-mono-tech text-[10px] font-medium tracking-[0.08em] text-[var(--fg-secondary)]">
              {secondaryBadge.toUpperCase()}
            </span>
          </div>

          {hasCycle && (
            <span className="font-mono-tech text-[11.5px] text-[var(--fg-secondary)]">
              {cycleIndex + 1} / {cycle.length} · use ← → keys or buttons below
            </span>
          )}
        </div>
      </header>

      {/* Scrollable Body — keyed by node so a fresh card starts at scrollTop 0
          synchronously at mount (no one-frame flash of the previous offset) */}
      <div
        key={node.id}
        className="playbook-scroll min-h-0 flex-1 overflow-y-auto px-6 py-5 [overscroll-behavior:contain]"
      >
        <div key={node.id} className="content-swap mx-auto w-full max-w-[64ch]">
        {/* Part 1 Step */}
        {node.kind === "step" &&
          (() => {
            const s = content.part1.steps.find((x) => x.n === node.index)!;
            return (
              <div>
                <div className="mb-3 flex items-center gap-2">
                  <span className="rounded-full border border-[var(--gold)]/50 bg-[var(--gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--gold-bright)]">
                    Stage {s.n} · {STAGE_SHORT_LABELS[s.n - 1]}
                  </span>
                </div>
                <Row label="WHAT YOU DO">
                  <Md text={s.do} />
                </Row>
                <Row label="WHAT IT SOUNDS LIKE">
                  <span className="font-serif text-[16.5px] italic text-[var(--fg)]">
                    “<Md text={s.sounds} />”
                  </span>
                </Row>
                <Row label="SOURCE">Part 1 table, Step {s.n}</Row>
              </div>
            );
          })()}

        {node.kind === "info1" && <Part1Info onOpenNode={onOpenNode} />}

        {/* Part 2 Principle */}
        {node.kind === "principle" &&
          (() => {
            const pr = content.part2.principles[node.index - 1];
            const quoteNums = [
              ...new Set(
                pr.paras.flatMap((p) =>
                  [...p.matchAll(/"([^"]{12,})"/g)].flatMap((m) => phraseSourceCalls(m[1])),
                ),
              ),
            ];
            return (
              <div>
                <div className="space-y-3">
                  {pr.paras.map((p, i) => (
                    <p key={i} className="text-[14.5px] leading-relaxed text-[var(--fg)]">
                      <Md text={p} />
                    </p>
                  ))}
                </div>
                <CallChips nums={quoteNums} onOpenCall={onOpenCall} />
              </div>
            );
          })()}

        {/* Part 3 Recipe */}
        {node.kind === "recipe" &&
          (() => {
            const r = content.part3.recipes[node.index - 1];
            return (
              <div>
                {r.fromLine && (
                  <p className="mb-3 rounded-lg border border-[var(--line)] bg-[var(--bg)]/50 px-3 py-2 text-[12.5px] italic text-[var(--fg-secondary)]">
                    <Md text={r.fromLine} />
                  </p>
                )}
                <div className="divide-y divide-[var(--line)]">
                  {r.steps
                    .filter((s) => s.label)
                    .map((s, i) => (
                      <div key={i} className="py-3 first:pt-1">
                        <p className="pb-label-sm">{s.label.toUpperCase()}</p>
                        {s.paras.map((p, j) => (
                          <p key={j} className="mt-1 text-[14px] leading-relaxed text-[var(--fg)]">
                            <Md text={p} />
                          </p>
                        ))}
                      </div>
                    ))}
                  {r.steps
                    .filter((s) => !s.label)
                    .map((s, i) => (
                      <div key={`n${i}`} className="py-3 text-[13.5px] italic text-[var(--fg-secondary)]">
                        {s.paras.map((p, j) => (
                          <p key={j}>
                            <Md text={p} />
                          </p>
                        ))}
                      </div>
                    ))}
                </div>
                <CallChips nums={recipeCallNumbers(r.fromLine)} onOpenCall={onOpenCall} />
              </div>
            );
          })()}

        {node.kind === "refTable" && <RefTable onOpenCall={onOpenCall} />}
        {node.kind === "phraseCat" && (
          <PhraseCard categoryIndex={node.index - 1} onOpenCall={onOpenCall} />
        )}

        {/* Part 5 Do/Don't Pair */}
        {node.kind === "pair" &&
          (() => {
            const pair = content.part5.pairs[node.index - 1];
            return (
              <div className="space-y-3">
                <div className="pb-turn-you">
                  <p className="pb-turn-label-you">DO</p>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--fg)]">
                    <Md text={pair.do} />
                  </p>
                </div>
                <div
                  className="pb-turn-they"
                  style={{
                    borderLeftColor: "color-mix(in srgb, var(--danger) 55%, transparent)",
                  }}
                >
                  <p className="pb-turn-label-they">DON&apos;T</p>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--fg-secondary)]">
                    <Md text={pair.dont} />
                  </p>
                </div>
              </div>
            );
          })()}

        {node.kind === "notes5" && (
          <PartOverview part={5} onOpenNode={onOpenNode} onOpenCall={onOpenCall} />
        )}

        {/* Part 6 Real Call — exact match to approved reference panel */}
        {node.kind === "call" &&
          (() => {
            const call = content.part6.calls[node.index - 1];
            return (
              <div>
                {/* CALL CONTEXT */}
                <div className="pb-card flex items-start gap-3 p-3.5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--line-strong)] bg-[var(--panel-elev)] text-[var(--gold)]">
                    <PartIcon part={7} size={14} />
                  </span>
                  <div className="min-w-0">
                    <p className="pb-label-sm">CALL CONTEXT</p>
                    <p className="mt-1 text-[13px] leading-snug text-[var(--fg-secondary)]">
                      <Md text={call.useItWhen} />
                    </p>
                  </div>
                </div>

                {/* CONVERSATION */}
                <p className="pb-label mt-5">CONVERSATION</p>
                <div className="mt-2.5 space-y-2.5">
                  {call.blocks.map((b, i) => {
                    const cleanSpeaker = unescapeText(b.speaker);
                    const isProspect =
                      /(Prospect|Doctor)/.test(b.speaker) && !/Caller/.test(b.speaker);
                    const isReflection = /Reflection/i.test(cleanSpeaker);
                    const isYou = /Caller/i.test(cleanSpeaker) && !isReflection && !isProspect;
                    const turnLabel = isYou
                      ? "YOU SAY"
                      : isProspect
                        ? "THEY SAY"
                        : isReflection
                          ? "POST-CALL REFLECTION"
                          : cleanSpeaker.toUpperCase();
                    return (
                      <div
                        key={i}
                        className={`${isYou ? "pb-turn-you" : "pb-turn-they"} flex items-start gap-2.5`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                            isYou
                              ? "border-[var(--line-neutral-strong)] bg-[var(--panel)] text-[var(--gold-secondary)]"
                              : "border-[var(--line-neutral)] text-[var(--muted)]"
                          }`}
                        >
                          <SpeakerIcon size={12} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className={isYou ? "pb-turn-label-you" : "pb-turn-label-they"}>
                            {turnLabel}
                          </p>
                          {b.paras.map((p, j) => (
                            <p
                              key={j}
                              className={`mt-1 leading-[1.6] ${
                                isYou
                                  ? "text-[15px] text-[var(--fg)]"
                                  : "text-[14px] text-[var(--fg-secondary)]"
                              }`}
                            >
                              <Md text={p} />
                            </p>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* OUTCOME */}
                <div className="pb-card mt-4 px-3.5 py-2.5" style={{ background: "color-mix(in srgb, var(--panel-elev) 50%, transparent)" }}>
                  <p className="pb-label-sm">OUTCOME</p>
                  <p className="mt-1 text-[13.5px] leading-snug text-[var(--fg)]">
                    <span className="font-medium text-[var(--fg-secondary)]">End state: </span>
                    <Md text={call.endState} />
                  </p>
                </div>
              </div>
            );
          })()}

        {node.kind === "callInfo" && <Part6Info onOpenCall={onOpenCall} />}
        {node.kind === "drill" && <DrillCard drillIndex={node.index - 1} />}

        {/* Part 8 One-Page Reference */}
        {node.kind === "part8" && (
          <div>
            <p className="text-[13.5px] italic text-[var(--fg-secondary)]">
              <Md text={content.part8.intro} />
            </p>
            <h3 className="pb-h3 mt-4">The Eight Steps</h3>
            <ol className="mt-2 space-y-1.5 text-[13.5px] leading-relaxed">
              {content.part8.steps.map((s, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenNode(`step${i + 1}`)}
                    className="pb-badge mt-0.5 transition hover:bg-[var(--gold)] hover:text-[#141008]"
                    title={`Open Part 1 Step ${i + 1}`}
                    aria-label={`Open Part 1 Step ${i + 1}`}
                  >
                    {i + 1}
                  </button>
                  <span>
                    <Md text={s} />
                  </span>
                </li>
              ))}
            </ol>
            <h3 className="pb-h3 mt-5">When They Object</h3>
            <div className="mt-2 grid gap-2.5">
              {content.part8.objects.map((o, i) => (
                <div key={i} className="space-y-2">
                  <div className="pb-turn-they">
                    <p className="pb-turn-label-they">THEY SAY</p>
                    <p className="mt-1 font-serif text-[15px] leading-snug text-[var(--fg-secondary)]">
                      <Md text={o.say} />
                    </p>
                  </div>
                  <div className="pb-turn-you">
                    <p className="pb-turn-label-you">YOU SAY</p>
                    <p className="mt-1 text-[14px] leading-relaxed text-[var(--fg)]">
                      <Md text={o.youSay} />
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <h3 className="pb-h3 mt-5">The Rules</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13.5px] leading-relaxed text-[var(--fg)]">
              {content.part8.rules.map((r, i) => (
                <li key={i}>
                  <Md text={r} />
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[13.5px] italic leading-relaxed text-[var(--fg-secondary)]">
              <Md text={content.part8.closing} />
            </p>

          </div>
        )}

        {node.kind === "part" && (
          <PartOverview part={node.part} onOpenNode={onOpenNode} onOpenCall={onOpenCall} />
        )}

        {/* RELATED CONTENT (genuine content-derived links) */}
        {related.length > 0 && (
          <div className="mt-5 border-t border-[var(--line)] pt-4">
            <p className="pb-label">
              RELATED CONTENT
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {related.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenNode(item.id)}
                  className="pb-row-btn items-center"
                  style={{ minHeight: 48 }}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--line)] bg-[var(--panel-elev)] text-[var(--gold)]">
                    <PartIcon
                      part={
                        item.id.startsWith("principle")
                          ? 2
                          : item.id.startsWith("recipe")
                            ? 3
                            : item.id.startsWith("cat")
                              ? 4
                              : item.id.startsWith("call")
                                ? 6
                                : item.id.startsWith("step")
                                  ? 1
                                  : 8
                      }
                      size={14}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono-tech text-[10px] font-semibold text-[var(--gold)]">
                      {item.partLabel}
                    </span>
                    <span className="block truncate text-[12px] font-medium text-[var(--fg)]">
                      {item.title}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Footer Prev / Next */}
      <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--line-neutral)] bg-[var(--panel-elev)]/45 px-5 py-3">
        {hasCycle && prevNode && nextNode ? (
          <>
            <button type="button" onClick={onPrev} className="pb-btn">
              <span aria-hidden="true">←</span>
              <span>Previous ({shortNodeTag(prevNode)})</span>
            </button>
            <button type="button" onClick={onNext} className="pb-btn-gold">
              <span>Next ({shortNodeTag(nextNode)})</span>
              <span aria-hidden="true">→</span>
            </button>
          </>
        ) : (
          <span className="font-mono-tech text-[11px] text-[var(--muted)]">
            {eyebrowFor(node)} · Verbatim Playbook Source
          </span>
        )}
      </footer>
    </article>
  );
}
