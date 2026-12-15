"use client";

import React, { useMemo, useState } from "react";
import { content, unescapeText } from "@/lib/model";
import { getRelatedForNode } from "@/lib/relationships";
import { PartIcon } from "../PlaybookIcons";
import GlassSurface from "./GlassSurface";

type CallTab = "transcript" | "analysis" | "takeaways";

interface TurnInfo {
  index: number;
  spokenText: string;
  isYou: boolean;
  isProspect: boolean;
  isReflection: boolean;
  speakerLabel: string;
}

function cleanDialogueText(raw: string): string {
  return unescapeText(raw)
    .replace(/\*\*|__/g, "")
    .replace(/(^|\s)\*([^*\s][^*]*)\*(?=$|\s|[.,;:!?")])/g, "$1$2");
}

function buildTurnInfo(num: number): TurnInfo[] {
  const call = content.part6.calls[num - 1];
  if (!call) return [];
  return call.blocks.map((b, i) => {
    const cleanSpeaker = unescapeText(b.speaker);
    const isProspect = /(Prospect|Doctor)/.test(b.speaker) && !/Caller/.test(b.speaker);
    const isReflection = /Reflection/i.test(cleanSpeaker);
    const isYou = /Caller/i.test(cleanSpeaker) && !isReflection && !isProspect;
    const speakerLabel = isYou
      ? "You"
      : isProspect
        ? "Prospect"
        : isReflection
          ? "Post-Call Reflection"
          : cleanSpeaker;
    return {
      index: i,
      spokenText: cleanDialogueText(b.paras.join(" ")),
      isYou,
      isProspect,
      isReflection,
      speakerLabel,
    };
  });
}

interface CallTranscriptProps {
  num: number;
  onOpenNode: (id: string) => void;
  onSelectCall: (num: number) => void;
}

export default function CallTranscript({
  num,
  onOpenNode,
  onSelectCall,
}: CallTranscriptProps) {
  const call = content.part6.calls[num - 1];
  const [tab, setTab] = useState<CallTab>("transcript");
  const turns = useMemo(() => buildTurnInfo(num), [num]);
  const related = useMemo(() => getRelatedForNode(`call${num}`), [num]);

  if (!call) return null;

  const reflectionBlocks = call.blocks.filter((b) => /Reflection/i.test(unescapeText(b.speaker)));
  const callerTurns = turns.filter((t) => t.isYou);
  const prospectTurns = turns.filter((t) => t.isProspect);

  const tabs: { id: CallTab; label: string }[] = [
    { id: "transcript", label: "Transcript" },
    { id: "analysis", label: "Analysis" },
    { id: "takeaways", label: "Takeaways" },
  ];

  return (
    <div className="mobile-screen-enter flex min-h-0 flex-1 flex-col">
      {/* Tabs */}
      <div
        className="flex shrink-0 border-b border-white/[0.1] bg-[#080B10]/80 px-5"
        role="tablist"
        aria-label="Call view sections"
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`relative min-h-[44px] flex-1 text-[13.5px] font-medium transition ${
                active ? "text-[#F4F0E8]" : "text-[#777E88] hover:text-[#B9BAC0]"
              }`}
            >
              {t.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[#F2C45D] shadow-[0_0_8px_rgba(242,196,93,0.6)]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div
        key={`call-body-${num}`}
        className="playbook-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4"
      >
        {tab === "transcript" && (
          <div>
            <h1 className="font-serif text-[23px] font-medium leading-snug text-[#F4F0E8]">
              {unescapeText(call.title)}
            </h1>
            <p className="mt-1 text-[12.5px] text-[#777E88]">
              {call.blocks.length} {call.blocks.length === 1 ? "turn" : "turns"}
            </p>

            {/* Chronological Dialogue with vertical timeline indicator */}
            <div className="relative mt-5 space-y-4">
              {call.blocks.map((b, i) => {
                const turn = turns[i];
                const isYou = turn?.isYou;
                const isReflection = turn?.isReflection;
                return (
                  <div key={i} className="relative flex items-start gap-3">
                    {/* Vertical timeline connector */}
                    {i < call.blocks.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-[-18px] left-[19px] top-10 w-px bg-white/[0.12]"
                      />
                    )}
                    {/* Speaker pill badge */}
                    <span
                      className={`relative z-10 mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold tracking-[0.04em] ${
                        isYou
                          ? "border-[rgba(230,183,88,0.65)] bg-[linear-gradient(135deg,#E8B74E,#FFD978)] text-[#1A1408]"
                          : isReflection
                            ? "border-[rgba(147,196,216,0.45)] bg-[#141A23] text-[#93C4D8]"
                            : "border-white/[0.16] bg-[#161D28] text-[#D2D4DA]"
                      }`}
                    >
                      {isYou ? "You" : isReflection ? "Note" : "Them"}
                    </span>

                    <div
                      className={`min-w-0 flex-1 rounded-2xl border px-4 py-3 text-left transition ${
                        isYou
                          ? "border-[rgba(230,183,88,0.28)] bg-[linear-gradient(145deg,rgba(242,196,93,0.08),rgba(20,26,35,0.86))]"
                          : "border-white/[0.10] bg-[#121822]/90"
                      }`}
                    >
                      <span
                        className={`block font-mono-tech text-[10px] font-semibold tracking-[0.16em] ${
                          isYou ? "text-[#F2C45D]" : isReflection ? "text-[#93C4D8]" : "text-[#8A9095]"
                        }`}
                      >
                        {turn?.speakerLabel.toUpperCase()}
                      </span>
                      <div className="mt-1 space-y-1.5">
                        {b.paras.map((p, j) => (
                          <p
                            key={j}
                            className={`text-[14.5px] leading-[1.58] ${
                              isYou ? "text-[#F4F0E8]" : "text-[#D2D4DA]"
                            }`}
                          >
                            {cleanDialogueText(p)}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "analysis" && (
          <div className="space-y-4">
            <GlassSurface goldEdge className="p-4">
              <p className="font-mono-tech text-[10.5px] font-semibold tracking-[0.16em] text-[#C6A65F]">
                WHEN TO USE THIS CALL
              </p>
              <p className="mt-2 text-[15px] leading-relaxed text-[#F4F0E8]">
                {cleanDialogueText(call.useItWhen)}
              </p>
            </GlassSurface>

            <GlassSurface className="p-4">
              <p className="font-mono-tech text-[10.5px] font-semibold tracking-[0.16em] text-[#C6A65F]">
                CALL METRICS
              </p>
              <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                <div>
                  <p className="font-serif text-[24px] text-[#F2C45D]">{prospectTurns.length}</p>
                  <p className="text-[11px] text-[#B9BAC0]">Prospect turns</p>
                </div>
                <div>
                  <p className="font-serif text-[24px] text-[#F2C45D]">{call.blocks.length}</p>
                  <p className="text-[11px] text-[#B9BAC0]">Turns</p>
                </div>
                <div>
                  <p className="font-serif text-[24px] text-[#F2C45D]">{callerTurns.length}</p>
                  <p className="text-[11px] text-[#B9BAC0]">Caller Turns</p>
                </div>
              </div>
            </GlassSurface>

            {related.length > 0 && (
              <div>
                <p className="font-mono-tech text-[11px] font-semibold tracking-[0.16em] text-[#C6A65F]">
                  LINKED PRINCIPLES, RECIPES &amp; PHRASES
                </p>
                <div className="mt-2.5 grid gap-2">
                  {related.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onOpenNode(item.id)}
                      className="flex min-h-[54px] items-center gap-3 rounded-2xl border border-white/[0.11] bg-white/[0.04] px-3.5 py-2.5 text-left transition hover:border-[rgba(230,183,88,0.45)]"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.12] bg-[#141A23] text-[#F2C45D]">
                        <PartIcon
                          part={
                            item.id.startsWith("principle")
                              ? 2
                              : item.id.startsWith("recipe")
                                ? 3
                                : 4
                          }
                          size={15}
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-mono-tech text-[10px] font-semibold text-[#C6A65F]">
                          {item.partLabel}
                        </span>
                        <span className="block truncate text-[13.5px] font-medium text-[#F4F0E8]">
                          {item.title}
                        </span>
                      </span>
                      <span aria-hidden="true" className="text-[#777E88]">
                        ›
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "takeaways" && (
          <div className="space-y-4">
            <GlassSurface goldEdge className="p-4">
              <p className="font-mono-tech text-[10.5px] font-semibold tracking-[0.16em] text-[#C6A65F]">
                END STATE / OUTCOME
              </p>
              <p className="mt-2 font-serif text-[20px] leading-snug text-[#F4F0E8]">
                {cleanDialogueText(call.endState)}
              </p>
            </GlassSurface>

            {reflectionBlocks.length > 0 && (
              <GlassSurface className="p-4">
                <p className="font-mono-tech text-[10.5px] font-semibold tracking-[0.16em] text-[#93C4D8]">
                  POST-CALL REFLECTION
                </p>
                {reflectionBlocks.map((rb, idx) => (
                  <div key={idx} className="mt-2 space-y-2">
                    {rb.paras.map((p, j) => (
                      <p key={j} className="text-[14.5px] leading-relaxed text-[#E9E5DA]">
                        {cleanDialogueText(p)}
                      </p>
                    ))}
                  </div>
                ))}
              </GlassSurface>
            )}

            <div>
              <p className="font-mono-tech text-[10.5px] font-semibold tracking-[0.16em] text-[#C6A65F]">
                KEY CALLER MOVES
              </p>
              <div className="mt-2.5 space-y-2.5">
                {callerTurns.slice(0, 4).map((t) => (
                  <div
                    key={t.index}
                    className="rounded-2xl border border-white/[0.10] bg-white/[0.035] px-4 py-3"
                  >
                    <p className="font-serif text-[15.5px] italic leading-snug text-[#F4F0E8]">
                      “{t.spokenText}”
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                disabled={num <= 1}
                onClick={() => onSelectCall(Math.max(1, num - 1))}
                className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-white/[0.14] bg-white/[0.04] text-[13px] font-medium text-[#F4F0E8] disabled:opacity-35"
              >
                ← Prev Call
              </button>
              <button
                type="button"
                disabled={num >= content.part6.calls.length}
                onClick={() => onSelectCall(Math.min(content.part6.calls.length, num + 1))}
                className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-[rgba(230,183,88,0.45)] bg-[rgba(242,196,93,0.12)] text-[13px] font-semibold text-[#FFD978] disabled:opacity-35"
              >
                Next Call →
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
