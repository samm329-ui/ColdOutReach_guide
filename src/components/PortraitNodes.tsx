"use client";

import React from "react";
import { content, pillLabelFromHeading, unescapeText } from "@/lib/model";
import {
  PORTRAIT_CLUSTER_GAP_X,
  PORTRAIT_CLUSTER_GAP_Y,
  PORTRAIT_CLUSTER_PILL_H,
  PORTRAIT_NODE_CENTERS,
  PORTRAIT_NODE_H,
  PORTRAIT_NODE_W,
  PORTRAIT_SEQ_RADIUS,
  PORTRAIT_SEQ_SPACING,
  STAGE_SHORT_LABELS,
  portraitClusterLayout,
  portraitNodeInnerAnchor,
  portraitPart1SequenceY,
  polarToWorld,
  RADIAL,
  SECTION_LAYOUTS,
  type ViewMode,
} from "@/lib/geometry";

/**
 * Portrait (phone) rendering of the eight part nodes.
 *
 * Desktop draws a full card + data motif per part (SectionMotifs). At phone
 * fit zoom those cards become unreadable slivers, so the portrait
 * composition renders one compact, large-type node per part instead —
 * icon, title, count — placed radially around the central 33-call ring at
 * each part's desktop ring-anchor angle. Nodes, connector paths and child
 * nodes all live in the same world coordinate system and share the one
 * camera transform (page → KnowledgeCanvas), so endpoints stay attached
 * through every pan/zoom/flight exactly as on desktop.
 *
 * Focused region: the node never moves (only the camera flies to it); its
 * associated content appears as a compact cluster immediately outward —
 * one column for ≤6 items, two columns beyond that — grouped in a single
 * container joined by one short stub (see geometry.portraitClusterLayout).
 * Part 1 keeps its sequential meaning: eight numbered circles on one
 * continuous horizontal track. Tapping a child opens its detail sheet.
 * Part 6 is the central hub itself.
 */

interface PortraitNodesProps {
  activePart: number | null;
  selectedId: string | null;
  hoverId: string | null;
  viewMode: ViewMode;
  onSelectNode: (id: string) => void;
  onHoverNode: (id: string | null) => void;
  reducedMotion?: boolean;
}

interface CompactSpec {
  part: number;
  lines: string[];
  sub: string;
  clickId: string;
  aria: string;
}

const NODE_SPECS: CompactSpec[] = [
  { part: 1, lines: ["Anatomy of a", "Cold Call"], sub: "8 steps", clickId: "info1", aria: "Part 1: Anatomy of a Cold Call — 8 steps" },
  { part: 2, lines: ["Core", "Principles"], sub: "10 principles", clickId: "part2", aria: "Part 2: Core Principles — 10 key habits from 33 real calls" },
  { part: 3, lines: ["Objection", "Playbook"], sub: "8 recipes + table", clickId: "part3", aria: "Part 3: Objection and Rejection Playbook — 8 response recipes and reference table" },
  { part: 4, lines: ["Phrase", "Bank"], sub: "37 phrases", clickId: "part4", aria: "Part 4: Phrase Bank — 6 categories, 37 phrases" },
  { part: 5, lines: ["Do's & Don'ts"], sub: "12 pairs", clickId: "part5", aria: "Part 5: Do's and Don'ts — 12 practical pairs" },
  { part: 7, lines: ["Rejection", "Drills"], sub: "8 scenarios", clickId: "part7", aria: "Part 7: Rejection Drills — 8 practice scenarios (not real calls)" },
  { part: 8, lines: ["One-Page", "Reference"], sub: "8 quick cards", clickId: "part8", aria: "Part 8: One-Page Reference — quick reference cards linked to the 8 steps" },
];

/** Which part a selected node belongs to (for keeping the parent node lit
 *  while one of its children is open in the sheet). */
function partOfNodeId(id: string | null): number | null {
  if (!id) return null;
  if (id.startsWith("step") || id === "info1") return 1;
  if (id.startsWith("principle")) return 2;
  if (id.startsWith("recipe") || id === "refTable") return 3;
  if (id.startsWith("cat")) return 4;
  if (id.startsWith("pair") || id === "notes5") return 5;
  if (id.startsWith("call")) return 6;
  if (id.startsWith("drill")) return 7;
  if (id === "part8") return 8;
  const m = id.match(/^part(\d)$/);
  return m ? Number(m[1]) : null;
}

function truncate(s: string, max: number): string {
  const clean = unescapeText(s)
    .replace(/\*\*|__/g, "")
    .replace(/(^|\s)\*([^*\s][^*]*)\*(?=$|\s|[.,;:!?")])/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

interface ChildSpec {
  id: string;
  main: string;
  sub: string;
  /** Short glyph shown in the pill's left badge circle (number/code). */
  badge: string;
}

function childrenForPart(part: number): ChildSpec[] {
  switch (part) {
    case 2:
      return content.part2.principles.map((pr) => ({
        id: `principle${pr.n}`,
        main: truncate(pr.title, 26),
        sub: `Principle ${pr.n}`,
        badge: String(pr.n),
      }));
    case 3:
      return [
        ...content.part3.recipes.map((r) => ({
          id: `recipe${r.code}`,
          main: `Recipe ${r.code}`,
          sub: truncate(pillLabelFromHeading(r.title), 24),
          badge: r.code,
        })),
        { id: "refTable", main: "Reference Table", sub: "13 rows", badge: "T" },
      ];
    case 4:
      return content.part4.categories.map((c, i) => ({
        id: `cat${i + 1}`,
        main: c.name,
        sub: `${c.phrases.length} phrases`,
        badge: String(i + 1),
      }));
    case 5:
      return content.part5.pairs.map((pair, i) => ({
        id: `pair${i + 1}`,
        main: `Pair ${i + 1}`,
        sub: truncate(pair.do, 24),
        badge: String(i + 1),
      }));
    case 7:
      return content.part7.drills.map((d) => ({
        id: `drill${d.code}`,
        main: `Drill ${d.code}`,
        sub: truncate(d.title, 24),
        badge: d.code,
      }));
    case 8:
      return content.part8.steps.map((_, i) => ({
        id: `step${i + 1}`,
        main: `Step ${i + 1}`,
        sub: STAGE_SHORT_LABELS[i] ?? "",
        badge: String(i + 1),
      }));
    default:
      return [];
  }
}

/** Small inline icons (24-unit grid, scaled into place) — same paths as the
 *  HTML PartIcon set, redrawn here because SVG <g> cannot host components. */
function NodeIcon({ part, x, y, selected }: { part: number; x: number; y: number; selected: boolean }) {
  const stroke = selected ? "var(--gold-bright)" : "var(--gold-secondary)";
  const common = {
    transform: `translate(${x}, ${y}) scale(1.7)`,
    stroke,
    strokeWidth: 1.5,
    fill: "none",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (part) {
    case 1:
      return (
        <g {...common}>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <path d="M8.5 8h7M8.5 12h7M8.5 16h4.5" />
        </g>
      );
    case 2:
      return (
        <g {...common}>
          <path d="M12 3l9 4.5-9 4.5-9-4.5z" />
          <path d="M3 12l9 4.5 9-4.5" />
          <path d="M3 16.5l9 4.5 9-4.5" />
        </g>
      );
    case 3:
      return (
        <g {...common}>
          <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 18.5 16H9l-5 4V5.5z" />
          <circle cx="9" cy="10" r="0.9" fill="var(--gold)" stroke="none" />
          <circle cx="12" cy="10" r="0.9" fill="var(--gold)" stroke="none" />
          <circle cx="15" cy="10" r="0.9" fill="var(--gold)" stroke="none" />
        </g>
      );
    case 4:
      return (
        <g {...common}>
          <path d="M4 6h16M4 10h11M4 14h16M4 18h9" />
        </g>
      );
    case 5:
      return (
        <g {...common}>
          <circle cx="8.5" cy="9.5" r="4.5" />
          <path d="M6.8 9.5l1.2 1.2 2.4-2.4" stroke="var(--gold-bright)" />
          <circle cx="16.5" cy="15.5" r="4.5" stroke="var(--muted)" />
          <path d="M15 14l3 3M18 14l-3 3" stroke="var(--fg-secondary)" />
        </g>
      );
    case 7:
      return (
        <g {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="4.5" />
          <circle cx="12" cy="12" r="1.3" fill="var(--gold-bright)" stroke="none" />
          <path d="M16.5 7.5L20 4" />
        </g>
      );
    default:
      return (
        <g {...common}>
          <rect x="4" y="3.5" width="16" height="17" rx="2" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </g>
      );
  }
}

// Focused-region clusters (pill size, grid, container, placement) are laid
// out in geometry.ts (`portraitClusterLayout`) so the renderer and the focus
// camera frame exactly the same span. Part 1's sequence geometry likewise
// lives there (`portraitPart1SequenceY`, PORTRAIT_SEQ_*).

export default function PortraitNodes({
  activePart,
  selectedId,
  hoverId,
  onSelectNode,
  onHoverNode,
}: PortraitNodesProps) {
  const handleKey = (e: React.KeyboardEvent, id: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      onSelectNode(id);
    }
  };

  const selectedPart = partOfNodeId(selectedId);
  const focusPart = activePart ?? selectedPart;
  const isFocused = (part: number) => focusPart === part;

  const nodeOpacity = (part: number) => {
    if (focusPart === null) return 1;
    if (isFocused(part)) return 1;
    if (hoverId === `part${part}`) return 0.85;
    return 0.45;
  };

  return (
    <g>
      {/* Connector stubs: node inner edge → its ring anchor point. Same
          anchor angles as desktop, so cross-arcs and these stubs always
          meet the ring at the identical points. */}
      {NODE_SPECS.map((spec) => {
        const a = portraitNodeInnerAnchor(spec.part);
        const angle = spec.part === 1 ? 0 : SECTION_LAYOUTS[spec.part].ringAnchorAngle ?? 0;
        const ringPt = polarToWorld(angle, RADIAL.outerRing);
        const lit = isFocused(spec.part);
        return (
          <g key={`pconn-${spec.part}`} opacity={nodeOpacity(spec.part)} pointerEvents="none">
            <path
              d={`M ${a.x} ${a.y} L ${ringPt.x} ${ringPt.y}`}
              fill="none"
              stroke={lit ? "var(--gold-bright)" : "var(--gold)"}
              strokeOpacity={lit ? 0.85 : 0.45}
              strokeWidth={lit ? 2 : 1.6}
              strokeDasharray="3 4"
              className="conn-drift"
            />
            <circle
              cx={ringPt.x}
              cy={ringPt.y}
              r={lit ? 3.4 : 2.4}
              fill={lit ? "var(--gold-bright)" : "var(--gold)"}
              fillOpacity={lit ? 0.95 : 0.55}
            />
          </g>
        );
      })}

      {/* Compact part nodes */}
      {NODE_SPECS.map((spec, idx) => {
        const c = PORTRAIT_NODE_CENTERS[spec.part];
        const focused = isFocused(spec.part);
        const hovered = hoverId === `part${spec.part}`;
        const x0 = c.x - PORTRAIT_NODE_W / 2;
        const y0 = c.y - PORTRAIT_NODE_H / 2;
        const singleLine = spec.lines.length === 1;
        return (
          <g
            key={`pnode-${spec.part}`}
            opacity={nodeOpacity(spec.part)}
            className="reveal-svg"
            style={{ animationDelay: `${120 + idx * 60}ms` }}
          >
            <g
              role="button"
              tabIndex={0}
              data-node-id={`part${spec.part}`}
              aria-label={spec.aria}
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode(spec.clickId);
              }}
              onKeyDown={(e) => handleKey(e, spec.clickId)}
              onMouseEnter={() => onHoverNode(`part${spec.part}`)}
              onMouseLeave={() => onHoverNode(null)}
              className="cursor-pointer outline-none"
            >
              {/* Generous invisible hit area (nodes stay ≥44px tall on screen
                  at fit; this keeps sub-fit taps forgiving too) */}
              <rect x={x0 - 12} y={y0 - 12} width={PORTRAIT_NODE_W + 24} height={PORTRAIT_NODE_H + 24} fill="transparent" />
              {focused && (
                <rect
                  x={x0 - 8}
                  y={y0 - 8}
                  width={PORTRAIT_NODE_W + 16}
                  height={PORTRAIT_NODE_H + 16}
                  rx={29}
                  fill="none"
                  stroke="var(--gold-bright)"
                  strokeOpacity={0.3}
                  strokeWidth={1.4}
                  pointerEvents="none"
                />
              )}
              <rect
                x={x0}
                y={y0}
                width={PORTRAIT_NODE_W}
                height={PORTRAIT_NODE_H}
                rx={22}
                fill="url(#cardGlass)"
                className="card-surface"
                fillOpacity={focused ? 1 : hovered ? 0.96 : 0.9}
                stroke={focused ? "var(--gold-bright)" : hovered ? "rgba(240, 235, 221, 0.62)" : "rgba(240, 235, 221, 0.42)"}
                strokeOpacity={focused ? 0.95 : 1}
                strokeWidth={focused ? 2.8 : 1.9}
              />
              {focused && (
                <rect
                  x={x0 + 2}
                  y={y0 + 2}
                  width={PORTRAIT_NODE_W - 4}
                  height={PORTRAIT_NODE_H - 4}
                  rx={20}
                  fill="url(#cardWash)"
                  className="glow-breathe"
                  pointerEvents="none"
                />
              )}
              <NodeIcon part={spec.part} x={c.x - 20} y={y0 + 16} selected={focused} />
              {spec.lines.map((ln, li) => (
                <text
                  key={li}
                  x={c.x}
                  y={
                    singleLine
                      ? c.y + 18
                      : c.y - 8 + li * 46
                  }
                  textAnchor="middle"
                  className="font-serif"
                  fontSize={singleLine ? 36 : 39}
                  fontWeight={600}
                  fill={focused ? "var(--fg)" : "var(--fg)"}
                >
                  {ln}
                </text>
              ))}
              <text
                x={c.x}
                y={y0 + PORTRAIT_NODE_H - 22}
                textAnchor="middle"
                className="font-serif"
                fontSize={27}
                fontStyle="italic"
                fill="var(--fg-secondary)"
              >
                {spec.sub}
              </text>
            </g>
          </g>
        );
      })}

      {/* Focused-region children: fan outward from the active part node.
          Unrelated regions stay subdued (opacity above); these stay lit. */}
      {focusPart !== null && focusPart !== 6 && (() => {
        const center = PORTRAIT_NODE_CENTERS[focusPart];
        if (!center) return null;

        // Part 1 is a SEQUENCE, not a fan: eight numbered circles on one
        // continuous horizontal track between the node and the hub ring,
        // exactly the desktop meaning. A single short tick joins the node
        // to the track's midpoint (between steps 4 and 5) — the steps are
        // never each wired back to the card.
        if (focusPart === 1) {
          const seqY = portraitPart1SequenceY();
          const stepX = (i: number) => center.x + (i - 3.5) * PORTRAIT_SEQ_SPACING;
          const activeStep = selectedId?.startsWith("step")
            ? Number(selectedId.replace("step", ""))
            : 4;
          return (
            <g pointerEvents="none">
              <line
                x1={center.x}
                y1={center.y + PORTRAIT_NODE_H / 2}
                x2={center.x}
                y2={seqY}
                stroke="var(--gold)"
                strokeOpacity={0.5}
                strokeWidth={1.2}
                strokeDasharray="3 4"
                className="conn-drift"
              />
              <line
                x1={stepX(0)}
                y1={seqY}
                x2={stepX(7)}
                y2={seqY}
                stroke="var(--gold)"
                strokeOpacity={0.35}
                strokeWidth={2}
              />
              <line
                x1={stepX(0)}
                y1={seqY}
                x2={stepX(Math.max(0, activeStep - 1))}
                y2={seqY}
                stroke="var(--gold-bright)"
                strokeOpacity={0.85}
                strokeWidth={2.4}
              />
              {content.part1.steps.slice(0, 7).map((s, i) => (
                <polygon
                  key={`p1arr-${s.n}`}
                  points="-4,-3.2 4,0 -4,3.2"
                  transform={`translate(${(stepX(i) + stepX(i + 1)) / 2}, ${seqY})`}
                  fill="var(--gold)"
                  fillOpacity={s.n < activeStep ? 0.9 : 0.45}
                />
              ))}
              {content.part1.steps.map((s, i) => {
                const p = { x: stepX(i), y: seqY };
                const isSel = selectedId === `step${s.n}`;
                const labelLines =
                  STAGE_SHORT_LABELS[i] === "Handle Objection"
                    ? ["Handle", "Objection"]
                    : [STAGE_SHORT_LABELS[i] ?? `Step ${s.n}`];
                return (
                  <g
                    key={`p1step-${s.n}`}
                    role="button"
                    tabIndex={0}
                    data-node-id={`step${s.n}`}
                    aria-label={`Part 1 Step ${s.n}: ${STAGE_SHORT_LABELS[i]}`}
                    pointerEvents="all"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectNode(`step${s.n}`);
                    }}
                    onKeyDown={(e) => handleKey(e, `step${s.n}`)}
                    className="cursor-pointer outline-none"
                  >
                    <circle cx={p.x} cy={p.y} r={PORTRAIT_SEQ_RADIUS + 14} fill="transparent" />
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={PORTRAIT_SEQ_RADIUS}
                      fill={isSel ? "var(--gold)" : "var(--panel)"}
                      stroke={isSel ? "var(--gold-bright)" : "var(--gold)"}
                      strokeWidth={isSel ? 1.8 : 1.3}
                    />
                    <text
                      x={p.x}
                      y={p.y + 11}
                      textAnchor="middle"
                      className="font-mono-tech"
                      fontSize={32}
                      fontWeight={700}
                      fill={isSel ? "var(--on-gold)" : "var(--gold-bright)"}
                    >
                      {s.n}
                    </text>
                    {labelLines.map((ln, li) => (
                      <text
                        key={li}
                        x={p.x}
                        y={
                          labelLines.length > 1
                            ? p.y + 56 + li * 24
                            : p.y + 64
                        }
                        textAnchor="middle"
                        fontSize={13}
                        fontWeight={isSel ? 600 : 500}
                        fill={isSel ? "var(--fg)" : "var(--fg-secondary)"}
                      >
                        {ln}
                      </text>
                    ))}
                  </g>
                );
              })}
            </g>
          );
        }

        const children = childrenForPart(focusPart);
        const cluster = portraitClusterLayout(focusPart);
        if (children.length === 0 || !cluster) return null;
        // Associated content sits as one compact, organized collection
        // immediately outward of the node (reference panel 2): a single
        // close column of pills for most parts, two columns for Part 5 /
        // Part 8. Each pill carries a small badge circle and left-aligned
        // text squeezed to the pill width — text never spills outside.
        // Single-column pills get one short connector from the node edge;
        // two-column grids get a single stub to the group's near edge.
        const { cols, rows, pillW, gridW, containerCenter, side } = cluster;
        const pillH = PORTRAIT_CLUSTER_PILL_H;
        const mainFont = cols === 1 ? 20 : 19;
        const textMaxW = pillW - 72;
        const stubTo = {
          x: containerCenter.x - side * (gridW / 2),
          y: containerCenter.y,
        };
        return (
          <g pointerEvents="none">
            {cols === 2 && (
              <>
                <line
                  x1={center.x + side * (PORTRAIT_NODE_W / 2)}
                  y1={center.y}
                  x2={stubTo.x}
                  y2={stubTo.y}
                  stroke="var(--gold)"
                  strokeOpacity={0.55}
                  strokeWidth={1.4}
                />
                <circle
                  cx={stubTo.x}
                  cy={stubTo.y}
                  r={4}
                  fill="var(--gold)"
                  fillOpacity={0.85}
                />
              </>
            )}
            {children.map((child, i) => {
              const col = i % cols;
              const row = Math.floor(i / cols);
              const pc = {
                x:
                  containerCenter.x +
                  (col - (cols - 1) / 2) * (pillW + PORTRAIT_CLUSTER_GAP_X),
                y:
                  containerCenter.y +
                  (row - (rows - 1) / 2) * (pillH + PORTRAIT_CLUSTER_GAP_Y),
              };
              const isSel = selectedId === child.id;
              const mainEst = child.main.length * (mainFont * 0.52);
              const subEst = child.sub.length * 8.1;
              const pillEdge = {
                x: pc.x - side * (pillW / 2),
                y: pc.y,
              };
              const nodeEdgePt = {
                x: center.x + side * (PORTRAIT_NODE_W / 2),
                y: center.y + (pc.y - center.y) * 0.35,
              };
              const ctrl = {
                x: center.x + side * (PORTRAIT_NODE_W / 2 + 27),
                y: pc.y,
              };
              const badgeCx = pc.x - pillW / 2 + 30;
              const textX = pc.x - pillW / 2 + 58;
              return (
                <g key={`pchild-${child.id}`}>
                  {cols === 1 && (
                    <>
                      <path
                        d={`M ${nodeEdgePt.x} ${nodeEdgePt.y} Q ${ctrl.x} ${ctrl.y} ${pillEdge.x} ${pillEdge.y}`}
                        fill="none"
                        stroke={isSel ? "var(--gold-bright)" : "var(--gold)"}
                        strokeOpacity={isSel ? 0.9 : 0.55}
                        strokeWidth={isSel ? 1.6 : 1.3}
                      />
                      <circle
                        cx={pillEdge.x}
                        cy={pillEdge.y}
                        r={3.5}
                        fill={isSel ? "var(--gold-bright)" : "var(--gold)"}
                        fillOpacity={0.9}
                      />
                    </>
                  )}
                  <g
                    role="button"
                    tabIndex={0}
                    data-node-id={child.id}
                    aria-label={`${child.main} — ${child.sub}`}
                    pointerEvents="all"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectNode(child.id);
                    }}
                    onKeyDown={(e) => handleKey(e, child.id)}
                    onMouseEnter={() => onHoverNode(child.id)}
                    onMouseLeave={() => onHoverNode(null)}
                    className="cursor-pointer outline-none"
                  >
                    <rect
                      x={pc.x - pillW / 2 - 8}
                      y={pc.y - pillH / 2 - 8}
                      width={pillW + 16}
                      height={pillH + 16}
                      fill="transparent"
                    />
                    <rect
                      x={pc.x - pillW / 2}
                      y={pc.y - pillH / 2}
                      width={pillW}
                      height={pillH}
                      rx={16}
                      fill={isSel ? "var(--gold)" : "var(--panel)"}
                      fillOpacity={isSel ? 1 : 0.92}
                      stroke={isSel ? "var(--gold-bright)" : "var(--line-strong)"}
                      strokeOpacity={isSel ? 1 : 0.9}
                      strokeWidth={isSel ? 1.6 : 1.2}
                    />
                    <circle
                      cx={badgeCx}
                      cy={pc.y}
                      r={17}
                      fill={isSel ? "#141008" : "var(--panel-elev)"}
                      fillOpacity={isSel ? 0.16 : 1}
                      stroke={isSel ? "#141008" : "var(--gold)"}
                      strokeOpacity={isSel ? 0.55 : 0.75}
                      strokeWidth={1.2}
                    />
                    <text
                      x={badgeCx}
                      y={pc.y + 5}
                      textAnchor="middle"
                      className="font-mono-tech"
                      fontSize={15}
                      fontWeight={700}
                      fill={isSel ? "#141008" : "var(--gold-bright)"}
                    >
                      {child.badge}
                    </text>
                    <text
                      x={textX}
                      y={pc.y - 2}
                      className="font-serif"
                      fontSize={mainFont}
                      fontWeight={600}
                      fill={isSel ? "#141008" : "var(--fg)"}
                      {...(mainEst > textMaxW
                        ? {
                            textLength: textMaxW,
                            lengthAdjust: "spacingAndGlyphs" as const,
                          }
                        : {})}
                    >
                      {child.main}
                    </text>
                    <text
                      x={textX}
                      y={pc.y + 22}
                      className="font-mono-tech"
                      fontSize={13.5}
                      fill={isSel ? "#3d2f14" : "var(--fg-secondary)"}
                      {...(subEst > textMaxW
                        ? {
                            textLength: textMaxW,
                            lengthAdjust: "spacingAndGlyphs" as const,
                          }
                        : {})}
                    >
                      {child.sub}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        );
      })()}

    </g>
  );
}
