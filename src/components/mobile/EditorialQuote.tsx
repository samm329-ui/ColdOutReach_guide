"use client";

import React from "react";

interface EditorialQuoteProps {
  quote: string;
  sourceCalls?: number[];
  onOpenCall?: (num: number) => void;
  className?: string;
}

/**
 * Editorial quotation surface for principles and call highlights:
 * dark glass card, large gold opening quotation mark, Cormorant Garamond italic text,
 * and subtle gold edge illumination.
 */
export default function EditorialQuote({
  quote,
  sourceCalls = [],
  onOpenCall,
  className = "",
}: EditorialQuoteProps) {
  return (
    <figure
      className={`relative overflow-hidden rounded-2xl border border-[rgba(230,183,88,0.34)] bg-[linear-gradient(150deg,rgba(242,196,93,0.075),rgba(20,26,35,0.78)_45%,rgba(13,17,25,0.9))] px-5 pb-4 pt-4 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,217,120,0.08)] ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none block font-serif text-[38px] font-semibold leading-[0.8] text-[#F2C45D]"
      >
        “
      </span>
      <blockquote className="mt-1 font-serif text-[17.5px] italic leading-[1.45] text-[#F4F0E8]">
        “{quote}”
      </blockquote>
      {sourceCalls.length > 0 && onOpenCall && (
        <figcaption className="mt-3 flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#777E88]">
          <span>From</span>
          {sourceCalls.map((cn) => (
            <button
              key={cn}
              type="button"
              onClick={() => onOpenCall(cn)}
              className="inline-flex min-h-[28px] items-center rounded-full border border-[rgba(230,183,88,0.45)] bg-[rgba(242,196,93,0.08)] px-2.5 font-mono-tech text-[11px] font-semibold text-[#FFD978] transition active:scale-95"
              aria-label={`Open call C${String(cn).padStart(2, "0")}`}
            >
              C{String(cn).padStart(2, "0")}
            </button>
          ))}
        </figcaption>
      )}
    </figure>
  );
}
