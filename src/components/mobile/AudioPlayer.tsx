"use client";

import React, { useMemo } from "react";

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

interface AudioPlayerProps {
  isPlaying: boolean;
  currentTime: number;
  totalDuration: number;
  voiceSupported: boolean;
  voiceEnabled: boolean;
  onTogglePlay: () => void;
  onSeek: (timeSeconds: number) => void;
  onToggleVoice: () => void;
  /** Deterministic heights derived from turn word counts (no random noise). */
  barHeights: number[];
}

/**
 * Synchronized transcript playback bar for Screen 06.
 * Waveform responds ONLY when playback is active; clicking bars seeks directly.
 */
export default function AudioPlayer({
  isPlaying,
  currentTime,
  totalDuration,
  voiceSupported,
  voiceEnabled,
  onTogglePlay,
  onSeek,
  onToggleVoice,
  barHeights,
}: AudioPlayerProps) {
  const progress = totalDuration > 0 ? Math.min(1, Math.max(0, currentTime / totalDuration)) : 0;

  const bars = useMemo(() => {
    const count = 34;
    return Array.from({ length: count }, (_, i) => {
      const src = barHeights[i % Math.max(1, barHeights.length)] ?? 14;
      return Math.max(6, Math.min(34, src));
    });
  }, [barHeights]);

  const handleWaveformClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    onSeek(ratio * totalDuration);
  };

  return (
    <div className="border-b border-white/[0.08] bg-[#0B0F17]/65 px-5 pb-3.5 pt-2.5">
      <div className="flex items-center gap-3.5">
        {/* Gold circular play/pause control */}
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? "Pause call walkthrough" : "Play call walkthrough"}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#E8B74E,#FFD978)] text-[#1A1408] shadow-[0_4px_18px_rgba(242,196,93,0.34)] transition active:scale-95"
        >
          {isPlaying ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5.5v13l11-6.5z" />
            </svg>
          )}
        </button>

        {/* Interactive waveform */}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Playback position"
          aria-valuemin={0}
          aria-valuemax={Math.round(totalDuration)}
          aria-valuenow={Math.round(currentTime)}
          onClick={handleWaveformClick}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") onSeek(Math.max(0, currentTime - 10));
            if (e.key === "ArrowRight") onSeek(Math.min(totalDuration, currentTime + 10));
          }}
          className="flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-between gap-[2.5px]"
        >
          {bars.map((h, i) => {
            const ratio = (i + 0.5) / bars.length;
            const passed = ratio <= progress;
            const nearHead = isPlaying && Math.abs(ratio - progress) < 0.08;
            return (
              <span
                key={i}
                aria-hidden="true"
                className={`w-[2.5px] rounded-full transition-[height,background-color] duration-200 ${
                  passed
                    ? "bg-[#F2C45D]"
                    : nearHead
                      ? "bg-[#FFD978]/65"
                      : "bg-white/[0.2]"
                }`}
                style={{
                  height: `${nearHead ? Math.min(36, h + 6) : h}px`,
                }}
              />
            );
          })}
        </div>
      </div>

      <div className="mt-1.5 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-2">
          <span className="font-mono-tech text-[10px] tracking-[0.12em] text-[#777E88]">
            TIMED TRANSCRIPT
          </span>
          {voiceSupported && (
            <button
              type="button"
              onClick={onToggleVoice}
              aria-pressed={voiceEnabled}
              className={`rounded-full border px-2 py-0.5 font-mono-tech text-[9.5px] tracking-[0.08em] transition ${
                voiceEnabled
                  ? "border-[rgba(230,183,88,0.5)] bg-[rgba(242,196,93,0.12)] text-[#FFD978]"
                  : "border-white/[0.12] text-[#777E88]"
              }`}
            >
              {voiceEnabled ? "VOICE ON" : "SILENT"}
            </button>
          )}
        </div>
        <span className="font-mono-tech tracking-[0.06em] text-[#B9BAC0]">
          {formatTime(currentTime)} / {formatTime(totalDuration)}
        </span>
      </div>
    </div>
  );
}
