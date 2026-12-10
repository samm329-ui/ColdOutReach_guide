"use client";

import React from "react";

interface GlassSurfaceProps {
  children: React.ReactNode;
  className?: string;
  goldEdge?: boolean;
  style?: React.CSSProperties;
}

/**
 * Restrained dark glass container following the design token palette:
 * rgba(255,255,255,0.045) over midnight navy with hairline border.
 */
export default function GlassSurface({
  children,
  className = "",
  goldEdge = false,
  style,
}: GlassSurfaceProps) {
  return (
    <div
      style={style}
      className={`rounded-2xl border backdrop-blur-md ${
        goldEdge
          ? "border-[rgba(230,183,88,0.42)] bg-[linear-gradient(155deg,rgba(242,196,93,0.09),rgba(20,26,35,0.82)_42%,rgba(13,17,25,0.92))]"
          : "border-white/[0.12] bg-white/[0.045]"
      } ${className}`}
    >
      {children}
    </div>
  );
}
