"use client";

import React from "react";
import type { TopTab } from "@/lib/mobile-navigation";

interface MobileBottomNavProps {
  active: TopTab;
  onNavigate: (tab: TopTab) => void;
}

export default function MobileBottomNav({ active, onNavigate }: MobileBottomNavProps) {
  const tabs: { id: TopTab; label: string; renderIcon: (isActive: boolean) => React.ReactNode }[] = [
    {
      id: "home",
      label: "Explore",
      renderIcon: (isActive) => (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill={isActive ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3.5 10.5 12 3.8l8.5 6.7V19.5a1.5 1.5 0 0 1-1.5 1.5h-4.5v-5.5a1.5 1.5 0 0 0-1.5-1.5h-2a1.5 1.5 0 0 0-1.5 1.5V21H5a1.5 1.5 0 0 1-1.5-1.5z" />
        </svg>
      ),
    },
    {
      id: "parts",
      label: "Parts",
      renderIcon: (isActive) => (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill={isActive ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.65"
          aria-hidden="true"
        >
          <rect x="4" y="4" width="6.8" height="6.8" rx="1.6" />
          <rect x="13.2" y="4" width="6.8" height="6.8" rx="1.6" />
          <rect x="4" y="13.2" width="6.8" height="6.8" rx="1.6" />
          <rect x="13.2" y="13.2" width="6.8" height="6.8" rx="1.6" />
        </svg>
      ),
    },
    {
      id: "practice",
      label: "Practice",
      renderIcon: (isActive) => (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="4.5" />
          <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
          {isActive && <path d="M16.5 7.5 20 4" />}
        </svg>
      ),
    },
    {
      id: "library",
      label: "Library",
      renderIcon: (isActive) => (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill={isActive ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6.5 3.5h11V20l-5.5-3.8-5.5 3.8z" />
        </svg>
      ),
    },
  ];

  return (
    <nav
      aria-label="Primary"
      className="relative z-20 shrink-0 border-t border-white/[0.09] bg-[#0B0F17]/92 px-2 pb-[max(0.45rem,env(safe-area-inset-bottom))] pt-1 backdrop-blur-xl"
    >
      <div className="flex items-stretch">
        {tabs.map((t) => {
          const isActive = active === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onNavigate(t.id)}
              aria-current={isActive ? "page" : undefined}
              aria-label={t.label}
              className={`relative flex min-h-[52px] flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium transition-colors ${
                isActive ? "text-[#FFD978]" : "text-[#9AA0A8] hover:text-[#D2D4DA]"
              }`}
            >
              {t.renderIcon(isActive)}
              <span>{t.label}</span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0.5 h-[2.5px] w-7 rounded-full bg-[#F2C45D] shadow-[0_0_12px_rgba(242,196,93,0.85)]"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
