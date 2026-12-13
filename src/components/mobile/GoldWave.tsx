"use client";

import React from "react";

interface GoldWaveProps {
  className?: string;
}

/**
 * Quiet teal wave signature behind the hero-to-stats transition.
 * Restrained ambient curve that never competes with text contrast.
 */
export default function GoldWave({ className = "" }: GoldWaveProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden ${className}`}
    >
      <svg
        viewBox="0 0 430 160"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id="pb-gold-wave-main" x1="0%" y1="40%" x2="100%" y2="20%">
            <stop offset="0%" stopColor="#17645E" stopOpacity="0" />
            <stop offset="18%" stopColor="#0F766E" stopOpacity="0.35" />
            <stop offset="48%" stopColor="#45A69C" stopOpacity="0.75" />
            <stop offset="76%" stopColor="#0F766E" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#17645E" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pb-gold-wave-sub" x1="0%" y1="60%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#17645E" stopOpacity="0" />
            <stop offset="30%" stopColor="#0F766E" stopOpacity="0.3" />
            <stop offset="70%" stopColor="#45A69C" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#17645E" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="pb-gold-wave-bloom" cx="46%" cy="56%" r="55%">
            <stop offset="0%" stopColor="rgba(15,118,110,0.11)" />
            <stop offset="52%" stopColor="rgba(15,118,110,0.045)" />
            <stop offset="100%" stopColor="rgba(246,249,248,0)" />
          </radialGradient>
          <linearGradient id="pb-gold-wave-sheen" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#45A69C" stopOpacity="0" />
            <stop offset="45%" stopColor="#45A69C" stopOpacity="0" />
            <stop offset="52%" stopColor="#D9F0ED" stopOpacity="0.9" />
            <stop offset="60%" stopColor="#45A69C" stopOpacity="0" />
            <stop offset="100%" stopColor="#45A69C" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Soft warm ambient bloom beneath the curve */}
        <ellipse cx="205" cy="96" rx="220" ry="64" fill="url(#pb-gold-wave-bloom)" />

        {/* Secondary fine light trail */}
        <path
          d="M -20 132 C 75 94, 152 68, 244 74 C 316 78, 378 52, 450 22"
          fill="none"
          stroke="url(#pb-gold-wave-sub)"
          strokeWidth="0.9"
          strokeLinecap="round"
        />

        {/* Primary luminous curve */}
        <path
          d="M -20 116 C 68 92, 134 52, 224 62 C 304 71, 368 42, 450 10"
          fill="none"
          stroke="url(#pb-gold-wave-main)"
          strokeWidth="1.65"
          strokeLinecap="round"
        />

        {/* Ambient traveling highlight along the primary curve */}
        <path
          d="M -20 116 C 68 92, 134 52, 224 62 C 304 71, 368 42, 450 10"
          fill="none"
          stroke="url(#pb-gold-wave-sheen)"
          strokeWidth="2.2"
          strokeLinecap="round"
          pathLength={100}
          className="mobile-wave-drift"
        />

        {/* Subtle outer upper curve */}
        <path
          d="M 10 144 C 110 112, 188 86, 286 92 C 346 96, 396 74, 450 48"
          fill="none"
          stroke="url(#pb-gold-wave-sub)"
          strokeWidth="0.7"
          strokeOpacity="0.45"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
