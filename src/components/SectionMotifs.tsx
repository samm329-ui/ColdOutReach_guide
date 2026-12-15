"use client";

import React from "react";
import { content } from "@/lib/model";
import {
  PART1_STAGES,
  polarToWorld,
  RADIAL,
  SECTION_LAYOUTS,
  type MapLayoutMode,
  type ViewMode,
} from "@/lib/geometry";
import PortraitNodes from "./PortraitNodes";

interface SectionMotifsProps {
  activePart: number | null;
  selectedId: string | null;
  hoverId: string | null;
  viewMode: ViewMode;
  onSelectNode: (id: string) => void;
  onHoverNode: (id: string | null) => void;
  reducedMotion?: boolean;
  autoPart?: number | null;
  /** "portrait" (phone) rearranges the same eight parts radially as compact
   *  nodes; "wide" is the untouched desktop/tablet composition. */
  layoutMode?: MapLayoutMode;
}

export default function SectionMotifs({
  activePart,
  selectedId,
  hoverId,
  viewMode,
  onSelectNode,
  onHoverNode,
  reducedMotion = false,
  autoPart = null,
  layoutMode = "wide",
}: SectionMotifsProps) {
  // Portrait phones: same parts, rearranged radially as compact nodes.
  // The desktop branch below is byte-for-byte the original composition.
  if (layoutMode === "portrait") {
    return (
      <PortraitNodes
        activePart={activePart}
        selectedId={selectedId}
        hoverId={hoverId}
        viewMode={viewMode}
        onSelectNode={onSelectNode}
        onHoverNode={onHoverNode}
        reducedMotion={reducedMotion}
      />
    );
  }
  const isPartFocused = (part: number) =>
    activePart === part ||
    (viewMode === "drills" && part === 7) ||
    (selectedId !== null && selectedId.startsWith(`part${part}`));

  const cardOpacity = (part: number) => {
    if (viewMode === "drills" && part !== 7) return 0.92;
    if (activePart !== null && activePart !== part) {
      if (hoverId === `part${part}`) return 0.95;
      return 0.92;
    }
    return 1;
  };

  const handleKey = (e: React.KeyboardEvent, id: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      onSelectNode(id);
    }
  };

  // Part 1 active stage number if any
  const activeStepNum = selectedId?.startsWith("step")
    ? Number(selectedId.replace("step", ""))
    : hoverId?.startsWith("step")
      ? Number(hoverId.replace("step", ""))
      : 4; // subtle highlight on stage 4 Discover when none picked, matching reference

  // Build smooth path through Part 1's 8 stages
  const stagePathD = PART1_STAGES.map((st, idx) =>
    idx === 0 ? `M ${st.x} ${st.y}` : `L ${st.x} ${st.y}`,
  ).join(" ");

  const activeStagePathD = PART1_STAGES.slice(0, Math.max(1, activeStepNum))
    .map((st, idx) => (idx === 0 ? `M ${st.x} ${st.y}` : `L ${st.x} ${st.y}`))
    .join(" ");

  const phraseMax = Math.max(...content.part4.categories.map((c) => c.phrases.length));

  return (
    <g>
      {/* Connector lines from flanking cards (Parts 2,3,4,5,7,8) to the outer ring */}
      {[2, 3, 4, 5, 7, 8].map((p) => {
        const layout = SECTION_LAYOUTS[p];
        if (!layout.card || layout.ringAnchorAngle === undefined) return null;
        const isRight = layout.card.cx > 0;
        const startX = isRight
          ? layout.card.cx - layout.card.w / 2
          : layout.card.cx + layout.card.w / 2;
        const startY = layout.card.cy;
        const ringPt = polarToWorld(layout.ringAnchorAngle, RADIAL.outerRing);
        const lit = activePart === p || hoverId === `part${p}`;
        return (
          <g key={`conn-${p}`} opacity={cardOpacity(p)} pointerEvents="none">
            <path
              d={`M ${startX} ${startY} Q ${(startX + ringPt.x) / 2} ${startY} ${ringPt.x} ${ringPt.y}`}
              fill="none"
              stroke={lit ? "var(--gold-bright)" : "var(--gold)"}
              strokeOpacity={lit ? 0.65 : 0.25}
              strokeWidth={lit ? 1.1 : 0.8}
              strokeDasharray="3 4"
              className="conn-drift"
            />
            <circle
              cx={ringPt.x}
              cy={ringPt.y}
              r={lit ? 3.2 : 2.2}
              fill={lit ? "var(--gold-bright)" : "var(--gold)"}
              fillOpacity={lit ? 0.9 : 0.5}
            />
          </g>
        );
      })}

      {/* ================= PART 1: ANATOMY OF A COLD CALL (TOP CENTER) ================= */}
      <g opacity={cardOpacity(1)}>
        {/* Subtle connector down to 12 o'clock on outer ring */}
        <line
          pointerEvents="none"
          x1={0}
          y1={-370}
          x2={0}
          y2={-RADIAL.outerRing}
          stroke="var(--gold)"
          strokeOpacity={activePart === 1 ? 0.65 : 0.25}
          strokeWidth={1}
          strokeDasharray="3 4"
          className="conn-drift"
        />

        {/* Header */}
        <g
          role="button"
          tabIndex={0}
          data-node-id="part1"
          aria-label="Part 1: Anatomy of a Cold Call — 8 steps"
          onClick={(e) => {
            e.stopPropagation();
            onSelectNode("info1");
          }}
          onKeyDown={(e) => handleKey(e, "info1")}
          onMouseEnter={() => onHoverNode("part1")}
          onMouseLeave={() => onHoverNode(null)}
          className="reveal-svg cursor-pointer outline-none"
          style={{ animationDelay: "120ms" }}
        >
          <rect x={-215} y={-500} width={430} height={54} rx={8} fill="transparent" />
          {/* Document icon */}
          <g transform="translate(-182, -488)" stroke="var(--gold)" strokeWidth="1.4" fill="none">
            <rect x="2" y="1" width="12" height="16" rx="2" />
            <path d="M5 6h6M5 9.5h6M5 13h4" />
          </g>
          <text
            x={10}
            y={-474}
            textAnchor="middle"
            className="font-serif"
            fontSize={24}
            fontWeight={600}
            fill={hoverId === "part1" || activePart === 1 ? "var(--gold-bright)" : "var(--fg)"}
          >
            Part 1 · Anatomy of a Cold Call
          </text>
          <text
            x={0}
            y={-452}
            textAnchor="middle"
            className="font-serif"
            fontSize={13}
            fontStyle="italic"
            fill="var(--gold)"
          >
            The 8-step structure every call follows
          </text>
        </g>

        {/* Curved 8-stage track */}
        <path
          d={stagePathD}
          fill="none"
          stroke="var(--gold)"
          strokeOpacity={0.28}
          strokeWidth={1.4}
          className="reveal-fade"
          style={{ animationDelay: "200ms" }}
        />
        <path
          d={activeStagePathD}
          fill="none"
          stroke="var(--gold-bright)"
          strokeOpacity={0.85}
          strokeWidth={2}
          pathLength={100}
          className="stage-draw"
          style={{ animationDelay: "250ms" }}
        />
        {/* Traveling light segment along the stage track (in-place) */}
        <path
          d={stagePathD}
          fill="none"
          stroke="var(--gold-bright)"
          strokeOpacity={0.55}
          strokeWidth={2}
          pathLength={100}
          className="border-travel"
          pointerEvents="none"
        />

        {/* Directional chevrons between stages */}
        {PART1_STAGES.slice(0, 7).map((st, idx) => {
          const next = PART1_STAGES[idx + 1];
          const mx = (st.x + next.x) / 2;
          const my = (st.y + next.y) / 2;
          const ang = (Math.atan2(next.y - st.y, next.x - st.x) * 180) / Math.PI;
          return (
            <polygon
              key={`arr-${st.n}`}
              points="-3,-2.5 3,0 -3,2.5"
              transform={`translate(${mx}, ${my}) rotate(${ang})`}
              fill="var(--gold)"
              fillOpacity={st.n < activeStepNum ? 0.9 : 0.45}
            />
          );
        })}

        {/* 8 Stage Nodes */}
        {PART1_STAGES.map((st, idx) => {
          const id = `step${st.n}`;
          const isSel = selectedId === id;
          const isHov = hoverId === id;
          const isHighlight = isSel || isHov || st.n === activeStepNum;
          const labelLines =
            st.shortLabel === "Handle Objection" ? ["Handle", "Objection"] : [st.shortLabel];
          return (
            <g
              key={id}
              role="button"
              tabIndex={0}
              data-node-id={id}
              aria-label={`Stage ${st.n}: ${st.shortLabel}`}
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode(id);
              }}
              onKeyDown={(e) => handleKey(e, id)}
              onMouseEnter={() => onHoverNode(id)}
              onMouseLeave={() => onHoverNode(null)}
              className="reveal-svg cursor-pointer outline-none"
              style={{ animationDelay: `${300 + idx * 65}ms` }}
            >
              {/* Invisible generous hit target */}
              <circle cx={st.x} cy={st.y} r={24} fill="transparent" />
              {isHighlight && (
                <circle
                  cx={st.x}
                  cy={st.y}
                  r={18}
                  fill="var(--gold)"
                  fillOpacity={0.14}
                  className="glow-breathe"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.45}
                  strokeWidth={1}
                />
              )}
              <circle
                cx={st.x}
                cy={st.y}
                r={isHighlight ? 13.5 : 12}
                fill={isSel ? "var(--gold)" : "var(--panel)"}
                stroke={isHighlight ? "var(--gold-bright)" : "var(--gold)"}
                strokeOpacity={isHighlight ? 1 : 0.65}
                strokeWidth={isHighlight ? 1.8 : 1.2}
              />
              <text
                x={st.x}
                y={st.y + 4}
                textAnchor="middle"
                className="font-mono-tech"
                fontSize={11}
                fontWeight={600}
                fill={isSel ? "var(--on-gold)" : isHighlight ? "var(--gold-bright)" : "var(--fg)"}
              >
                {st.n}
              </text>
              {labelLines.map((ln, li) => (
                <text
                  key={li}
                  x={st.x}
                  y={st.y + 26 + li * 11.5}
                  textAnchor="middle"
                  fontSize={10.5}
                  fontWeight={isHighlight ? 600 : 400}
                  fill={isHighlight ? "var(--fg)" : "var(--fg-secondary)"}
                >
                  {ln}
                </text>
              ))}
            </g>
          );
        })}
      </g>

      {/* ================= PART 2: CORE PRINCIPLES (UPPER-LEFT) ================= */}
      {(() => {
        const card = SECTION_LAYOUTS[2].card!;
        const flareClipId = "flareClip2";
        const x0 = card.cx - card.w / 2;
        const y0 = card.cy - card.h / 2;
        const selected = isPartFocused(2);
        const hovered = hoverId === "part2" || autoPart === 2;
        return (
          <g opacity={cardOpacity(2)} className="reveal-svg" style={{ animationDelay: "180ms", transform: autoPart === 2 ? "translateY(-3px)" : "translateY(0)", filter: autoPart === 2 ? "brightness(1.08)" : "brightness(1)", transition: "transform 400ms ease, filter 400ms ease" }}>
            <g
              role="button"
              tabIndex={0}
              data-node-id="part2"
              aria-label="Part 2: Core Principles — 10 key habits from 33 real calls"
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode("part2");
              }}
              onKeyDown={(e) => handleKey(e, "part2")}
              onMouseEnter={() => onHoverNode("part2")}
              onMouseLeave={() => onHoverNode(null)}
              className="cursor-pointer outline-none"
            >
              <rect
                x={card.cx - card.w / 2}
                y={card.cy - card.h / 2}
                width={card.w}
                height={card.h}
                rx={20}
                fill="url(#cardGlass)"
                className="card-surface"
                fillOpacity={selected ? 1 : hovered ? 0.96 : 0.88}
                stroke={selected ? "var(--gold-bright)" : hovered ? "rgba(240, 235, 221, 0.45)" : "rgba(240, 235, 221, 0.28)"}
                strokeOpacity={selected ? 0.95 : 1}
                strokeWidth={selected ? 1.5 : 1}
                filter={selected ? "url(#pbCardGlow)" : undefined}
              />
              {selected && (
                <g>
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="url(#cardWash)"
                  className="glow-breathe"
                  pointerEvents="none"
                />
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="none"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.12}
                  strokeWidth={3.5}
                  pathLength={100}
                  className="border-travel"
                  pointerEvents="none"
                />
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="none"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.45}
                  strokeWidth={1.5}
                  pathLength={100}
                  className="border-travel"
                  pointerEvents="none"
                />
                <clipPath id={flareClipId}>
                  <rect
                    x={card.cx - card.w / 2}
                    y={card.cy - card.h / 2}
                    width={card.w}
                    height={card.h}
                    rx={20}
                  />
                </clipPath>
                <circle
                  r={190}
                  fill="url(#flareGrad)"
                  clipPath={`url(#${flareClipId})`}
                  pointerEvents="none"
                >
                  {!reducedMotion && (
                    <animateMotion
                      dur="16s"
                      repeatCount="indefinite"
                      path={`M ${card.cx - card.w / 2 + 20} ${card.cy - card.h / 2} H ${card.cx + card.w / 2 - 20} A 20 20 0 0 1 ${card.cx + card.w / 2} ${card.cy - card.h / 2 + 20} V ${card.cy + card.h / 2 - 20} A 20 20 0 0 1 ${card.cx + card.w / 2 - 20} ${card.cy + card.h / 2} H ${card.cx - card.w / 2 + 20} A 20 20 0 0 1 ${card.cx - card.w / 2} ${card.cy + card.h / 2 - 20} V ${card.cy - card.h / 2 + 20} A 20 20 0 0 1 ${card.cx - card.w / 2 + 20} ${card.cy - card.h / 2} Z`}
                    />
                  )}
                </circle>
                </g>
              )}
              {/* Layers Icon */}
              <g
                transform={`translate(${x0 + 22}, ${y0 + 22})`}
                stroke={selected ? "var(--gold-bright)" : "var(--gold-secondary)"}
                strokeWidth="1.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 2l9 4.5-9 4.5-9-4.5z" />
                <path d="M3 11l9 4.5 9-4.5" />
                <path d="M3 15.5l9 4.5 9-4.5" />
              </g>
              <text
                x={x0 + 58}
                y={y0 + 30}
                className="font-mono-tech"
                fontSize={10.5}
                fontWeight={600}
                letterSpacing="0.18em"
                fill="var(--gold-secondary)"
              >
                PART 2
              </text>
              <text
                x={x0 + 58}
                y={y0 + 52}
                className="font-serif"
                fontSize={23}
                fontWeight={600}
                fill="var(--fg)"
              >
                Core Principles
              </text>
              <text
                x={x0 + 58}
                y={y0 + 70}
                className="font-serif"
                fontSize={13.5}
                fontStyle="italic"
                fill="var(--fg-secondary)"
              >
                10 key habits from 33 real calls
              </text>
            </g>

            {/* 10 Modular Principle Indicators */}
            <line x1={x0 + 22} x2={x0 + card.w - 22} y1={y0 + 96} y2={y0 + 96} stroke="var(--line)" strokeOpacity={0.6} pointerEvents="none" />
            <g transform={`translate(${x0 + 22}, ${y0 + 108})`}>
              {content.part2.principles.map((pr, idx) => {
                const pid = `principle${pr.n}`;
                const px = idx * 23.6;
                const isSel = selectedId === pid;
                const isHov = hoverId === pid;
                return (
                  <g
                    key={pid}
                    role="button"
                    tabIndex={0}
                    data-node-id={pid}
                    aria-label={`Principle ${pr.n}: ${pr.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectNode(pid);
                    }}
                    onKeyDown={(e) => handleKey(e, pid)}
                    onMouseEnter={() => onHoverNode(pid)}
                    onMouseLeave={() => onHoverNode(null)}
                    className="cursor-pointer outline-none"
                  >
                    <rect
                      x={px}
                      y={0}
                      width={20.5}
                      height={32}
                      rx={4}
                      fill={isSel ? "var(--gold)" : isHov ? "var(--gold-soft)" : "rgba(9, 11, 13, 0.32)"}
                      stroke={isSel || isHov ? "var(--gold-bright)" : "var(--line)"}
                      strokeWidth={1}
                    />
                    <rect
                      x={px + 4}
                      y={5}
                      width={12.5}
                      height={3}
                      rx={1.5}
                      fill={isSel ? "var(--on-gold)" : "var(--gold)"}
                      fillOpacity={isSel ? 0.9 : 0.7}
                    />
                    <text
                      x={px + 10.25}
                      y={24}
                      textAnchor="middle"
                      className="font-mono-tech"
                      fontSize={9.5}
                      fontWeight={600}
                      fill={isSel ? "var(--on-gold)" : isHov ? "var(--gold-bright)" : "var(--fg-secondary)"}
                    >
                      {pr.n}
                    </text>
                  </g>
                );
              })}
            </g>
          </g>
        );
      })()}

      {/* ================= PART 3: OBJECTION & REJECTION PLAYBOOK (MID-LEFT) ================= */}
      {(() => {
        const card = SECTION_LAYOUTS[3].card!;
        const flareClipId = "flareClip3";
        const x0 = card.cx - card.w / 2;
        const y0 = card.cy - card.h / 2;
        const selected = isPartFocused(3);
        const hovered = hoverId === "part3" || autoPart === 3;
        return (
          <g opacity={cardOpacity(3)} className="reveal-svg" style={{ animationDelay: "270ms", transform: autoPart === 3 ? "translateY(-3px)" : "translateY(0)", filter: autoPart === 3 ? "brightness(1.08)" : "brightness(1)", transition: "transform 400ms ease, filter 400ms ease" }}>
            <g
              role="button"
              tabIndex={0}
              data-node-id="part3"
              aria-label="Part 3: Objection and Rejection Playbook — 8 response recipes and reference table"
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode("part3");
              }}
              onKeyDown={(e) => handleKey(e, "part3")}
              onMouseEnter={() => onHoverNode("part3")}
              onMouseLeave={() => onHoverNode(null)}
              className="cursor-pointer outline-none"
            >
              <rect
                x={card.cx - card.w / 2}
                y={card.cy - card.h / 2}
                width={card.w}
                height={card.h}
                rx={20}
                fill="url(#cardGlass)"
                className="card-surface"
                fillOpacity={selected ? 1 : hovered ? 0.96 : 0.88}
                stroke={selected ? "var(--gold-bright)" : hovered ? "rgba(240, 235, 221, 0.45)" : "rgba(240, 235, 221, 0.28)"}
                strokeOpacity={selected ? 0.95 : 1}
                strokeWidth={selected ? 1.5 : 1}
                filter={selected ? "url(#pbCardGlow)" : undefined}
              />
              {selected && (
                <g>
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="url(#cardWash)"
                  className="glow-breathe"
                  pointerEvents="none"
                />
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="none"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.12}
                  strokeWidth={3.5}
                  pathLength={100}
                  className="border-travel"
                  pointerEvents="none"
                />
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="none"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.45}
                  strokeWidth={1.5}
                  pathLength={100}
                  className="border-travel"
                  pointerEvents="none"
                />
                <clipPath id={flareClipId}>
                  <rect
                    x={card.cx - card.w / 2}
                    y={card.cy - card.h / 2}
                    width={card.w}
                    height={card.h}
                    rx={20}
                  />
                </clipPath>
                <circle
                  r={190}
                  fill="url(#flareGrad)"
                  clipPath={`url(#${flareClipId})`}
                  pointerEvents="none"
                >
                  {!reducedMotion && (
                    <animateMotion
                      dur="16s"
                      repeatCount="indefinite"
                      path={`M ${card.cx - card.w / 2 + 20} ${card.cy - card.h / 2} H ${card.cx + card.w / 2 - 20} A 20 20 0 0 1 ${card.cx + card.w / 2} ${card.cy - card.h / 2 + 20} V ${card.cy + card.h / 2 - 20} A 20 20 0 0 1 ${card.cx + card.w / 2 - 20} ${card.cy + card.h / 2} H ${card.cx - card.w / 2 + 20} A 20 20 0 0 1 ${card.cx - card.w / 2} ${card.cy + card.h / 2 - 20} V ${card.cy - card.h / 2 + 20} A 20 20 0 0 1 ${card.cx - card.w / 2 + 20} ${card.cy - card.h / 2} Z`}
                    />
                  )}
                </circle>
                </g>
              )}
              {/* Speech Bubble Icon */}
              <g
                transform={`translate(${x0 + 22}, ${y0 + 22})`}
                stroke={selected ? "var(--gold-bright)" : "var(--gold-secondary)"}
                strokeWidth="1.5"
                fill="none"
              >
                <path d="M2 4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8l-4 4V4z" />
                <circle cx="8" cy="8.5" r="0.7" fill="var(--gold)" />
                <circle cx="11" cy="8.5" r="0.7" fill="var(--gold)" />
                <circle cx="14" cy="8.5" r="0.7" fill="var(--gold)" />
              </g>
              <text
                x={x0 + 56}
                y={y0 + 30}
                className="font-mono-tech"
                fontSize={10.5}
                fontWeight={600}
                letterSpacing="0.18em"
                fill="var(--gold-secondary)"
              >
                PART 3
              </text>
              <text
                x={x0 + 56}
                y={y0 + 48}
                className="font-serif"
                fontSize={21}
                fontWeight={600}
                fill="var(--fg)"
              >
                Objection &amp; Rejection
              </text>
              <text
                x={x0 + 56}
                y={y0 + 71}
                className="font-serif"
                fontSize={21}
                fontWeight={600}
                fill="var(--fg)"
              >
                Playbook
              </text>
              <text
                x={x0 + 56}
                y={y0 + 89}
                className="font-serif"
                fontSize={13.5}
                fontStyle="italic"
                fill="var(--fg-secondary)"
              >
                8 response recipes + reference table
              </text>
            </g>

            {/* Branching Recipe Motifs (A-H + Reference Table) */}
            <line x1={x0 + 20} x2={x0 + card.w - 20} y1={y0 + 100} y2={y0 + 100} stroke="var(--line)" strokeOpacity={0.6} pointerEvents="none" />
            <g transform={`translate(${x0 + 20}, ${y0 + 112})`}>
              {/* Branch trunk line */}
              <path
                d="M 120 -6 L 120 4 M 12 4 L 228 4"
                stroke="var(--gold)"
                strokeOpacity={0.35}
                strokeWidth={1}
                fill="none"
              />
              {content.part3.recipes.map((r, idx) => {
                const rid = `recipe${r.code}`;
                const rx = idx * 24;
                const isSel = selectedId === rid;
                const isHov = hoverId === rid;
                return (
                  <g
                    key={rid}
                    role="button"
                    tabIndex={0}
                    data-node-id={rid}
                    aria-label={`Recipe ${r.code}: ${r.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectNode(rid);
                    }}
                    onKeyDown={(e) => handleKey(e, rid)}
                    onMouseEnter={() => onHoverNode(rid)}
                    onMouseLeave={() => onHoverNode(null)}
                    className="cursor-pointer outline-none"
                  >
                    <line
                      x1={rx + 10.5}
                      y1={4}
                      x2={rx + 10.5}
                      y2={10}
                      stroke="var(--gold)"
                      strokeOpacity={0.35}
                      strokeWidth={1}
                    />
                    <rect
                      x={rx}
                      y={10}
                      width={21}
                      height={26}
                      rx={5}
                      fill={isSel ? "var(--gold)" : isHov ? "var(--gold-soft)" : "rgba(9, 11, 13, 0.32)"}
                      stroke={isSel || isHov ? "var(--gold-bright)" : "var(--line)"}
                      strokeWidth={1}
                    />
                    <text
                      x={rx + 10.5}
                      y={27}
                      textAnchor="middle"
                      className="font-mono-tech"
                      fontSize={10.5}
                      fontWeight={600}
                      fill={isSel ? "var(--on-gold)" : isHov ? "var(--gold-bright)" : "var(--fg)"}
                    >
                      {r.code}
                    </text>
                  </g>
                );
              })}

              {/* Reference Table Pill */}
              <g
                role="button"
                tabIndex={0}
                data-node-id="refTable"
                aria-label="Part 3 Reference Table — 13 rows"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectNode("refTable");
                }}
                onKeyDown={(e) => handleKey(e, "refTable")}
                onMouseEnter={() => onHoverNode("refTable")}
                onMouseLeave={() => onHoverNode(null)}
                className="cursor-pointer outline-none"
              >
                <line
                  x1={217}
                  y1={4}
                  x2={217}
                  y2={10}
                  stroke="var(--gold)"
                  strokeOpacity={0.35}
                  strokeWidth={1}
                />
                <rect
                  x={196}
                  y={10}
                  width={44}
                  height={26}
                  rx={5}
                  fill={selectedId === "refTable" ? "var(--gold)" : "var(--gold-soft)"}
                  stroke={
                    selectedId === "refTable" || hoverId === "refTable"
                      ? "var(--gold-bright)"
                      : "var(--line-strong)"
                  }
                  strokeWidth={1}
                />
                <text
                  x={218}
                  y={26.5}
                  textAnchor="middle"
                  className="font-mono-tech"
                  fontSize={9.5}
                  fontWeight={600}
                  fill={selectedId === "refTable" ? "#141008" : "var(--gold-bright)"}
                >
                  TABLE
                </text>
              </g>
            </g>
          </g>
        );
      })()}

      {/* ================= PART 5: DO'S AND DON'TS (LOWER-LEFT) ================= */}
      {(() => {
        const card = SECTION_LAYOUTS[5].card!;
        const flareClipId = "flareClip5";
        const x0 = card.cx - card.w / 2;
        const y0 = card.cy - card.h / 2;
        const selected = isPartFocused(5);
        const hovered = hoverId === "part5" || autoPart === 5;
        return (
          <g opacity={cardOpacity(5)} className="reveal-svg" style={{ animationDelay: "540ms", transform: autoPart === 5 ? "translateY(-3px)" : "translateY(0)", filter: autoPart === 5 ? "brightness(1.08)" : "brightness(1)", transition: "transform 400ms ease, filter 400ms ease" }}>
            <g
              role="button"
              tabIndex={0}
              data-node-id="part5"
              aria-label="Part 5: Do's and Don'ts — 12 practical pairs"
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode("part5");
              }}
              onKeyDown={(e) => handleKey(e, "part5")}
              onMouseEnter={() => onHoverNode("part5")}
              onMouseLeave={() => onHoverNode(null)}
              className="cursor-pointer outline-none"
            >
              <rect
                x={card.cx - card.w / 2}
                y={card.cy - card.h / 2}
                width={card.w}
                height={card.h}
                rx={20}
                fill="url(#cardGlass)"
                className="card-surface"
                fillOpacity={selected ? 1 : hovered ? 0.96 : 0.88}
                stroke={selected ? "var(--gold-bright)" : hovered ? "rgba(240, 235, 221, 0.45)" : "rgba(240, 235, 221, 0.28)"}
                strokeOpacity={selected ? 0.95 : 1}
                strokeWidth={selected ? 1.5 : 1}
                filter={selected ? "url(#pbCardGlow)" : undefined}
              />
              {selected && (
                <g>
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="url(#cardWash)"
                  className="glow-breathe"
                  pointerEvents="none"
                />
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="none"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.12}
                  strokeWidth={3.5}
                  pathLength={100}
                  className="border-travel"
                  pointerEvents="none"
                />
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="none"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.45}
                  strokeWidth={1.5}
                  pathLength={100}
                  className="border-travel"
                  pointerEvents="none"
                />
                <clipPath id={flareClipId}>
                  <rect
                    x={card.cx - card.w / 2}
                    y={card.cy - card.h / 2}
                    width={card.w}
                    height={card.h}
                    rx={20}
                  />
                </clipPath>
                <circle
                  r={190}
                  fill="url(#flareGrad)"
                  clipPath={`url(#${flareClipId})`}
                  pointerEvents="none"
                >
                  {!reducedMotion && (
                    <animateMotion
                      dur="16s"
                      repeatCount="indefinite"
                      path={`M ${card.cx - card.w / 2 + 20} ${card.cy - card.h / 2} H ${card.cx + card.w / 2 - 20} A 20 20 0 0 1 ${card.cx + card.w / 2} ${card.cy - card.h / 2 + 20} V ${card.cy + card.h / 2 - 20} A 20 20 0 0 1 ${card.cx + card.w / 2 - 20} ${card.cy + card.h / 2} H ${card.cx - card.w / 2 + 20} A 20 20 0 0 1 ${card.cx - card.w / 2} ${card.cy + card.h / 2 - 20} V ${card.cy - card.h / 2 + 20} A 20 20 0 0 1 ${card.cx - card.w / 2 + 20} ${card.cy - card.h / 2} Z`}
                    />
                  )}
                </circle>
                </g>
              )}
              {/* Check & Cross Paired Icon */}
              <g transform={`translate(${x0 + 20}, ${y0 + 24})`} strokeWidth="1.4" fill="none">
                <circle cx="9" cy="10" r="8" stroke={selected ? "var(--gold-bright)" : "var(--gold-secondary)"} />
                <path d="M5.5 10l2.2 2.2 4.5-4.5" stroke="var(--gold-bright)" />
                <circle cx="23" cy="20" r="8" stroke="var(--muted)" />
                <path d="M20 17l6 6M26 17l-6 6" stroke="var(--fg-secondary)" />
              </g>
              <text
                x={x0 + 64}
                y={y0 + 30}
                className="font-mono-tech"
                fontSize={10.5}
                fontWeight={600}
                letterSpacing="0.18em"
                fill="var(--gold-secondary)"
              >
                PART 5
              </text>
              <text
                x={x0 + 64}
                y={y0 + 52}
                className="font-serif"
                fontSize={23}
                fontWeight={600}
                fill="var(--fg)"
              >
                Do&apos;s and Don&apos;ts
              </text>
              <text
                x={x0 + 64}
                y={y0 + 70}
                className="font-serif"
                fontSize={13.5}
                fontStyle="italic"
                fill="var(--fg-secondary)"
              >
                12 practical pairs
              </text>
            </g>

            {/* 12 Paired Comparison Bars */}
            <line x1={x0 + 22} x2={x0 + card.w - 22} y1={y0 + 96} y2={y0 + 96} stroke="var(--line)" strokeOpacity={0.6} pointerEvents="none" />
            <g transform={`translate(${x0 + 22}, ${y0 + 108})`}>
              {content.part5.pairs.map((_, idx) => {
                const pid = `pair${idx + 1}`;
                const px = idx * 19.8;
                const isSel = selectedId === pid;
                const isHov = hoverId === pid;
                return (
                  <g
                    key={pid}
                    role="button"
                    tabIndex={0}
                    data-node-id={pid}
                    aria-label={`Do and Don't Pair ${idx + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectNode(pid);
                    }}
                    onKeyDown={(e) => handleKey(e, pid)}
                    onMouseEnter={() => onHoverNode(pid)}
                    onMouseLeave={() => onHoverNode(null)}
                    className="cursor-pointer outline-none"
                  >
                    <rect
                      x={px}
                      y={0}
                      width={16.5}
                      height={34}
                      rx={3.5}
                      fill={isSel ? "var(--gold-soft)" : "rgba(9, 11, 13, 0.32)"}
                      stroke={isSel || isHov ? "var(--gold-bright)" : "var(--line)"}
                      strokeWidth={1}
                    />
                    {/* Top positive Do dot */}
                    <circle
                      cx={px + 8.25}
                      cy={9}
                      r={3}
                      fill="var(--gold)"
                      fillOpacity={isSel || isHov ? 1 : 0.75}
                    />
                    {/* Hairline separator */}
                    <line
                      x1={px + 3}
                      y1={17}
                      x2={px + 13.5}
                      y2={17}
                      stroke="var(--line)"
                      strokeWidth={0.8}
                    />
                    {/* Bottom Don't bar */}
                    <rect
                      x={px + 5.25}
                      y={22}
                      width={6}
                      height={6}
                      rx={1}
                      fill="var(--danger)"
                      fillOpacity={isSel || isHov ? 0.95 : 0.55}
                    />
                  </g>
                );
              })}
            </g>
          </g>
        );
      })()}

      {/* ================= PART 8: ONE-PAGE REFERENCE (UPPER-RIGHT) ================= */}
      {(() => {
        const card = SECTION_LAYOUTS[8].card!;
        const flareClipId = "flareClip8";
        const x0 = card.cx - card.w / 2;
        const y0 = card.cy - card.h / 2;
        const selected = isPartFocused(8);
        const hovered = hoverId === "part8" || autoPart === 8;
        return (
          <g opacity={cardOpacity(8)} className="reveal-svg" style={{ animationDelay: "360ms", transform: autoPart === 8 ? "translateY(-3px)" : "translateY(0)", filter: autoPart === 8 ? "brightness(1.08)" : "brightness(1)", transition: "transform 400ms ease, filter 400ms ease" }}>
            <g
              role="button"
              tabIndex={0}
              data-node-id="part8"
              aria-label="Part 8: One-Page Reference — Quick reference cards linked to the 8 steps"
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode("part8");
              }}
              onKeyDown={(e) => handleKey(e, "part8")}
              onMouseEnter={() => onHoverNode("part8")}
              onMouseLeave={() => onHoverNode(null)}
              className="cursor-pointer outline-none"
            >
              <rect
                x={card.cx - card.w / 2}
                y={card.cy - card.h / 2}
                width={card.w}
                height={card.h}
                rx={20}
                fill="url(#cardGlass)"
                className="card-surface"
                fillOpacity={selected ? 1 : hovered ? 0.96 : 0.88}
                stroke={selected ? "var(--gold-bright)" : hovered ? "rgba(240, 235, 221, 0.45)" : "rgba(240, 235, 221, 0.28)"}
                strokeOpacity={selected ? 0.95 : 1}
                strokeWidth={selected ? 1.5 : 1}
                filter={selected ? "url(#pbCardGlow)" : undefined}
              />
              {selected && (
                <g>
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="url(#cardWash)"
                  className="glow-breathe"
                  pointerEvents="none"
                />
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="none"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.12}
                  strokeWidth={3.5}
                  pathLength={100}
                  className="border-travel"
                  pointerEvents="none"
                />
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="none"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.45}
                  strokeWidth={1.5}
                  pathLength={100}
                  className="border-travel"
                  pointerEvents="none"
                />
                <clipPath id={flareClipId}>
                  <rect
                    x={card.cx - card.w / 2}
                    y={card.cy - card.h / 2}
                    width={card.w}
                    height={card.h}
                    rx={20}
                  />
                </clipPath>
                <circle
                  r={190}
                  fill="url(#flareGrad)"
                  clipPath={`url(#${flareClipId})`}
                  pointerEvents="none"
                >
                  {!reducedMotion && (
                    <animateMotion
                      dur="16s"
                      repeatCount="indefinite"
                      path={`M ${card.cx - card.w / 2 + 20} ${card.cy - card.h / 2} H ${card.cx + card.w / 2 - 20} A 20 20 0 0 1 ${card.cx + card.w / 2} ${card.cy - card.h / 2 + 20} V ${card.cy + card.h / 2 - 20} A 20 20 0 0 1 ${card.cx + card.w / 2 - 20} ${card.cy + card.h / 2} H ${card.cx - card.w / 2 + 20} A 20 20 0 0 1 ${card.cx - card.w / 2} ${card.cy + card.h / 2 - 20} V ${card.cy - card.h / 2 + 20} A 20 20 0 0 1 ${card.cx - card.w / 2 + 20} ${card.cy - card.h / 2} Z`}
                    />
                  )}
                </circle>
                </g>
              )}
              <text
                x={x0 + 22}
                y={y0 + 30}
                className="font-mono-tech"
                fontSize={10.5}
                fontWeight={600}
                letterSpacing="0.18em"
                fill="var(--gold-secondary)"
              >
                PART 8
              </text>
              <text
                x={x0 + 22}
                y={y0 + 52}
                className="font-serif"
                fontSize={23}
                fontWeight={600}
                fill="var(--fg)"
              >
                One-Page Reference
              </text>
              <text
                x={x0 + 22}
                y={y0 + 70}
                className="font-serif"
                fontSize={13.5}
                fontStyle="italic"
                fill="var(--fg-secondary)"
              >
                Quick reference cards linked to the 8 steps
              </text>
              {/* Quick Card Icon on top-right */}
              <g
                transform={`translate(${x0 + card.w - 44}, ${y0 + 20})`}
                stroke={selected ? "var(--gold-bright)" : "var(--gold-secondary)"}
                strokeWidth="1.5"
                fill="none"
              >
                <rect x="2" y="1" width="16" height="19" rx="2" />
                <path d="M5.5 6h9M5.5 10h9M5.5 14h6" />
              </g>
            </g>

            {/* 8 Compact Reference Units Linked to Steps 1-8 */}
            <line x1={x0 + 22} x2={x0 + card.w - 22} y1={y0 + 96} y2={y0 + 96} stroke="var(--line)" strokeOpacity={0.6} pointerEvents="none" />
            <g transform={`translate(${x0 + 22}, ${y0 + 108})`}>
              {content.part8.steps.map((_, idx) => {
                const sn = idx + 1;
                const rx = idx * 29.6;
                const isStepSel = selectedId === `step${sn}` || selectedId === "part8";
                return (
                  <g
                    key={`p8-${sn}`}
                    role="button"
                    tabIndex={0}
                    data-node-id={`refUnit${sn}`}
                    aria-label={`Reference Unit ${sn}: Step ${sn}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectNode(`step${sn}`);
                    }}
                    onKeyDown={(e) => handleKey(e, `step${sn}`)}
                    onMouseEnter={() => onHoverNode("part8")}
                    onMouseLeave={() => onHoverNode(null)}
                    className="cursor-pointer outline-none"
                  >
                    <rect
                      x={rx}
                      y={0}
                      width={25}
                      height={32}
                      rx={4}
                      fill={isStepSel ? "var(--gold)" : "rgba(9, 11, 13, 0.32)"}
                      stroke={isStepSel ? "var(--gold-bright)" : "var(--line)"}
                      strokeWidth={1}
                    />
                    <path
                      d={`M ${rx + 5} 9 h 15 M ${rx + 5} 15 h 11`}
                      stroke={isStepSel ? "var(--on-gold)" : "var(--gold)"}
                      strokeOpacity={0.65}
                      strokeWidth={1.2}
                    />
                    <text
                      x={rx + 12.5}
                      y={27}
                      textAnchor="middle"
                      className="font-mono-tech"
                      fontSize={9}
                      fontWeight={600}
                      fill={isStepSel ? "var(--on-gold)" : "var(--fg-secondary)"}
                    >
                      S{sn}
                    </text>
                  </g>
                );
              })}
            </g>
          </g>
        );
      })()}

      {/* ================= PART 4: PHRASE BANK (MID-RIGHT) ================= */}
      {(() => {
        const card = SECTION_LAYOUTS[4].card!;
        const flareClipId = "flareClip4";
        const x0 = card.cx - card.w / 2;
        const y0 = card.cy - card.h / 2;
        const selected = isPartFocused(4);
        const hovered = hoverId === "part4" || autoPart === 4;
        return (
          <g opacity={cardOpacity(4)} className="reveal-svg" style={{ animationDelay: "450ms", transform: autoPart === 4 ? "translateY(-3px)" : "translateY(0)", filter: autoPart === 4 ? "brightness(1.08)" : "brightness(1)", transition: "transform 400ms ease, filter 400ms ease" }}>
            <g
              role="button"
              tabIndex={0}
              data-node-id="part4"
              aria-label="Part 4: Phrase Bank — 6 categories, 37 phrases"
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode("part4");
              }}
              onKeyDown={(e) => handleKey(e, "part4")}
              onMouseEnter={() => onHoverNode("part4")}
              onMouseLeave={() => onHoverNode(null)}
              className="cursor-pointer outline-none"
            >
              <rect
                x={card.cx - card.w / 2}
                y={card.cy - card.h / 2}
                width={card.w}
                height={card.h}
                rx={20}
                fill="url(#cardGlass)"
                className="card-surface"
                fillOpacity={selected ? 1 : hovered ? 0.96 : 0.88}
                stroke={selected ? "var(--gold-bright)" : hovered ? "rgba(240, 235, 221, 0.45)" : "rgba(240, 235, 221, 0.28)"}
                strokeOpacity={selected ? 0.95 : 1}
                strokeWidth={selected ? 1.5 : 1}
                filter={selected ? "url(#pbCardGlow)" : undefined}
              />
              {selected && (
                <g>
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="url(#cardWash)"
                  className="glow-breathe"
                  pointerEvents="none"
                />
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="none"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.12}
                  strokeWidth={3.5}
                  pathLength={100}
                  className="border-travel"
                  pointerEvents="none"
                />
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="none"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.45}
                  strokeWidth={1.5}
                  pathLength={100}
                  className="border-travel"
                  pointerEvents="none"
                />
                <clipPath id={flareClipId}>
                  <rect
                    x={card.cx - card.w / 2}
                    y={card.cy - card.h / 2}
                    width={card.w}
                    height={card.h}
                    rx={20}
                  />
                </clipPath>
                <circle
                  r={190}
                  fill="url(#flareGrad)"
                  clipPath={`url(#${flareClipId})`}
                  pointerEvents="none"
                >
                  {!reducedMotion && (
                    <animateMotion
                      dur="16s"
                      repeatCount="indefinite"
                      path={`M ${card.cx - card.w / 2 + 20} ${card.cy - card.h / 2} H ${card.cx + card.w / 2 - 20} A 20 20 0 0 1 ${card.cx + card.w / 2} ${card.cy - card.h / 2 + 20} V ${card.cy + card.h / 2 - 20} A 20 20 0 0 1 ${card.cx + card.w / 2 - 20} ${card.cy + card.h / 2} H ${card.cx - card.w / 2 + 20} A 20 20 0 0 1 ${card.cx - card.w / 2} ${card.cy + card.h / 2 - 20} V ${card.cy - card.h / 2 + 20} A 20 20 0 0 1 ${card.cx - card.w / 2 + 20} ${card.cy - card.h / 2} Z`}
                    />
                  )}
                </circle>
                </g>
              )}
              <text
                x={x0 + 22}
                y={y0 + 30}
                className="font-mono-tech"
                fontSize={10.5}
                fontWeight={600}
                letterSpacing="0.18em"
                fill="var(--gold-secondary)"
              >
                PART 4
              </text>
              <text
                x={x0 + 22}
                y={y0 + 52}
                className="font-serif"
                fontSize={23}
                fontWeight={600}
                fill="var(--fg)"
              >
                Phrase Bank
              </text>
              <text
                x={x0 + 22}
                y={y0 + 70}
                className="font-serif"
                fontSize={13.5}
                fontStyle="italic"
                fill="var(--fg-secondary)"
              >
                6 categories · 37 phrases
              </text>
              {/* Quote mark motif */}
              <text
                x={x0 + card.w - 30}
                y={y0 + 46}
                textAnchor="middle"
                className="font-serif"
                fontSize={34}
                fill="var(--gold)"
                fillOpacity={0.8}
              >
                ”
              </text>
            </g>

            {/* 6 Category Distribution Bars */}
            <line x1={x0 + 22} x2={x0 + card.w - 22} y1={y0 + 78} y2={y0 + 78} stroke="var(--line)" strokeOpacity={0.6} pointerEvents="none" />
            <g transform={`translate(${x0 + 22}, ${y0 + 90})`}>
              {content.part4.categories.map((cat, idx) => {
                const cid = `cat${idx + 1}`;
                const ry = idx * 11.6;
                const barW = (cat.phrases.length / phraseMax) * 116;
                const isSel = selectedId === cid;
                const isHov = hoverId === cid;
                const shortCat = cat.name.replace(" Questions", "").replace(" Lines", "");
                return (
                  <g
                    key={cid}
                    role="button"
                    tabIndex={0}
                    data-node-id={cid}
                    aria-label={`${cat.name}: ${cat.phrases.length} phrases`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectNode(cid);
                    }}
                    onKeyDown={(e) => handleKey(e, cid)}
                    onMouseEnter={() => onHoverNode(cid)}
                    onMouseLeave={() => onHoverNode(null)}
                    className="cursor-pointer outline-none"
                  >
                    <rect x={-4} y={ry - 1} width={244} height={11} rx={2} fill="transparent" />
                    <text
                      x={0}
                      y={ry + 8}
                      fontSize={9}
                      fontWeight={isSel || isHov ? 600 : 400}
                      fill={isSel || isHov ? "var(--gold-bright)" : "var(--fg-secondary)"}
                    >
                      {shortCat}
                    </text>
                    <rect
                      x={78}
                      y={ry + 2}
                      width={116}
                      height={5.5}
                      rx={2.75}
                      fill="rgba(9, 11, 13, 0.32)"
                      stroke="var(--line)"
                      strokeWidth={0.6}
                    />
                    <rect
                      x={78}
                      y={ry + 2}
                      width={barW}
                      height={5.5}
                      rx={2.75}
                      fill={isSel ? "var(--gold-bright)" : "var(--gold)"}
                      fillOpacity={isSel || isHov ? 1 : 0.72}
                    />
                    <text
                      x={236}
                      y={ry + 8}
                      textAnchor="end"
                      className="font-mono-tech"
                      fontSize={8.5}
                      fill={isSel || isHov ? "var(--gold-bright)" : "var(--muted)"}
                    >
                      {cat.phrases.length}
                    </text>
                  </g>
                );
              })}
            </g>
          </g>
        );
      })()}

      {/* ================= PART 7: REJECTION DRILLS (LOWER-RIGHT) ================= */}
      {(() => {
        const card = SECTION_LAYOUTS[7].card!;
        const flareClipId = "flareClip7";
        const x0 = card.cx - card.w / 2;
        const y0 = card.cy - card.h / 2;
        const selected = isPartFocused(7);
        const hovered = hoverId === "part7" || autoPart === 7;
        return (
          <g opacity={cardOpacity(7)} className="reveal-svg" style={{ animationDelay: "630ms", transform: autoPart === 7 ? "translateY(-3px)" : "translateY(0)", filter: autoPart === 7 ? "brightness(1.08)" : "brightness(1)", transition: "transform 400ms ease, filter 400ms ease" }}>
            <g
              role="button"
              tabIndex={0}
              data-node-id="part7"
              aria-label="Part 7: Rejection Drills — 8 practice scenarios (not real calls)"
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode("part7");
              }}
              onKeyDown={(e) => handleKey(e, "part7")}
              onMouseEnter={() => onHoverNode("part7")}
              onMouseLeave={() => onHoverNode(null)}
              className="cursor-pointer outline-none"
            >
              <rect
                x={card.cx - card.w / 2}
                y={card.cy - card.h / 2}
                width={card.w}
                height={card.h}
                rx={20}
                fill="url(#cardGlass)"
                className="card-surface"
                fillOpacity={selected ? 1 : hovered ? 0.96 : 0.88}
                stroke={selected ? "var(--gold-bright)" : hovered ? "rgba(240, 235, 221, 0.45)" : "rgba(240, 235, 221, 0.28)"}
                strokeOpacity={selected ? 0.95 : 1}
                strokeWidth={selected ? 1.5 : 1}
                filter={selected ? "url(#pbCardGlow)" : undefined}
              />
              {selected && (
                <g>
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="url(#cardWash)"
                  className="glow-breathe"
                  pointerEvents="none"
                />
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="none"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.12}
                  strokeWidth={3.5}
                  pathLength={100}
                  className="border-travel"
                  pointerEvents="none"
                />
                <rect
                  x={card.cx - card.w / 2}
                  y={card.cy - card.h / 2}
                  width={card.w}
                  height={card.h}
                  rx={20}
                  fill="none"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.45}
                  strokeWidth={1.5}
                  pathLength={100}
                  className="border-travel"
                  pointerEvents="none"
                />
                <clipPath id={flareClipId}>
                  <rect
                    x={card.cx - card.w / 2}
                    y={card.cy - card.h / 2}
                    width={card.w}
                    height={card.h}
                    rx={20}
                  />
                </clipPath>
                <circle
                  r={190}
                  fill="url(#flareGrad)"
                  clipPath={`url(#${flareClipId})`}
                  pointerEvents="none"
                >
                  {!reducedMotion && (
                    <animateMotion
                      dur="16s"
                      repeatCount="indefinite"
                      path={`M ${card.cx - card.w / 2 + 20} ${card.cy - card.h / 2} H ${card.cx + card.w / 2 - 20} A 20 20 0 0 1 ${card.cx + card.w / 2} ${card.cy - card.h / 2 + 20} V ${card.cy + card.h / 2 - 20} A 20 20 0 0 1 ${card.cx + card.w / 2 - 20} ${card.cy + card.h / 2} H ${card.cx - card.w / 2 + 20} A 20 20 0 0 1 ${card.cx - card.w / 2} ${card.cy + card.h / 2 - 20} V ${card.cy - card.h / 2 + 20} A 20 20 0 0 1 ${card.cx - card.w / 2 + 20} ${card.cy - card.h / 2} Z`}
                    />
                  )}
                </circle>
                </g>
              )}
              {/* Target Icon */}
              <g
                transform={`translate(${x0 + 22}, ${y0 + 24})`}
                stroke={selected ? "var(--gold-bright)" : "var(--gold-secondary)"}
                strokeWidth="1.5"
                fill="none"
              >
                <circle cx="11" cy="11" r="9" />
                <circle cx="11" cy="11" r="4.8" />
                <circle cx="11" cy="11" r="1.4" fill="var(--gold-bright)" stroke="none" />
                <path d="M16 6l4-4" />
              </g>
              <text
                x={x0 + 56}
                y={y0 + 28}
                className="font-mono-tech"
                fontSize={10.5}
                fontWeight={600}
                letterSpacing="0.18em"
                fill="var(--gold-secondary)"
              >
                PART 7
              </text>
              <text
                x={x0 + 56}
                y={y0 + 49}
                className="font-serif"
                fontSize={23}
                fontWeight={600}
                fill="var(--fg)"
              >
                Rejection Drills
              </text>
              <text
                x={x0 + 56}
                y={y0 + 67}
                className="font-serif"
                fontSize={13.5}
                fontStyle="italic"
                fill="var(--fg-secondary)"
              >
                8 practice scenarios (not real calls)
              </text>
            </g>

            {/* 8 Drill Scenario Sequence Nodes (A-H) */}
            <line x1={x0 + 22} x2={x0 + card.w - 22} y1={y0 + 84} y2={y0 + 84} stroke="var(--line)" strokeOpacity={0.6} pointerEvents="none" />
            <g transform={`translate(${x0 + 22}, ${y0 + 96})`}>
              {content.part7.drills.map((d, idx) => {
                const did = `drill${d.code}`;
                const dx = idx * 30.2;
                const isSel = selectedId === did;
                const isHov = hoverId === did;
                return (
                  <g
                    key={did}
                    role="button"
                    tabIndex={0}
                    data-node-id={did}
                    aria-label={`Drill ${d.code}: ${d.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectNode(did);
                    }}
                    onKeyDown={(e) => handleKey(e, did)}
                    onMouseEnter={() => onHoverNode(did)}
                    onMouseLeave={() => onHoverNode(null)}
                    className="cursor-pointer outline-none"
                  >
                    <rect
                      x={dx}
                      y={0}
                      width={25}
                      height={26}
                      rx={13}
                      fill={isSel ? "var(--gold)" : isHov ? "var(--gold-soft)" : "rgba(9, 11, 13, 0.32)"}
                      stroke={isSel || isHov ? "var(--gold-bright)" : "var(--line-strong)"}
                      strokeWidth={1}
                    />
                    <text
                      x={dx + 12.5}
                      y={16.5}
                      textAnchor="middle"
                      className="font-mono-tech"
                      fontSize={10.5}
                      fontWeight={600}
                      fill={isSel ? "var(--on-gold)" : isHov ? "var(--gold-bright)" : "var(--fg)"}
                    >
                      {d.code}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Mandatory Visible Label: NEW PRACTICE TEXT */}
            <g transform={`translate(${card.cx}, ${y0 + 132})`}>
              <rect
                x={-76}
                y={-11}
                width={152}
                height={22}
                rx={11}
                fill="rgba(9, 11, 13, 0.32)"
                stroke="var(--gold)"
                strokeOpacity={0.65}
                strokeWidth={1}
              />
              <text
                x={0}
                y={3.5}
                textAnchor="middle"
                className="font-mono-tech"
                fontSize={9.5}
                fontWeight={600}
                letterSpacing="0.14em"
                fill="var(--gold-bright)"
              >
                NEW PRACTICE TEXT
              </text>
            </g>
          </g>
        );
      })()}
    </g>
  );
}
