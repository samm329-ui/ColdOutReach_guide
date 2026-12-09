import contentData from "./content.json";

export interface StepItem { n: number; do: string; sounds: string }
export interface Principle { n: number; title: string; paras: string[] }
export interface RecipeStep { label: string; paras: string[] }
export interface Recipe { code: string; title: string; fromLine: string; steps: RecipeStep[] }
export interface CallBlock { speaker: string; paras: string[] }
export interface CallItem {
  num: number; title: string; useItWhen: string; blocks: CallBlock[];
  endState: string; lineStart: number; lineEnd: number; segmentLines: number;
}
export interface DrillBlock { label: string; paras: string[] }
export interface Drill { code: string; title: string; blocks: DrillBlock[] }

export interface ContentData {
  frontMatter: { title: string; tagline: string; builtFrom: string; whatsInside: string[]; howToPractise: string[]; howToUseHeading: string; howToUseIntro: string; editorialNote: string };
  part1: { steps: StepItem[]; ruleHeading: string; ruleParas: string[]; outcomesHeading: string; outcomes: string[]; closingLine: string; intro: string };
  part2: { intro: string; principles: Principle[] };
  part3: {
    intro: string;
    table: { hear: string; do: string; keyLine: string; calls: string }[];
    recipes: Recipe[];
  };
  part4: { intro: string; categories: { name: string; phrases: string[] }[] };
  part5: { pairs: { do: string; dont: string }[]; note: string; checkHeading: string; checklist: string[] };
  part6: { intro: string[]; calls: CallItem[] };
  part7: { intro: string; drills: Drill[] };
  part8: { intro: string; steps: string[]; objects: { say: string; youSay: string }[]; rules: string[]; closing: string };
}

export const content = contentData as unknown as ContentData;

export type NodeKind =
  | "part" | "step" | "info1" | "principle" | "recipe" | "refTable"
  | "phraseCat" | "pair" | "notes5" | "call" | "callInfo" | "drill" | "part8";

export interface MapNode {
  id: string;
  kind: NodeKind;
  part: number;
  label: string;       // short canvas/SVG label
  pillLabel?: string;  // pill text for recipe/category nodes
  index: number;       // 1-based order within part (0 for part title)
  x: number;
  y: number;
}

export interface MapLink {
  from: string;
  to: string;
  type: "spoke" | "chain" | "ref" | "phrase" | "stepRef";
}

export const REGIONS: Record<number, { x: number; y: number; title: string; sub: string }> = {
  1: { x: 0, y: 500, title: "Part 1 · Anatomy of a Cold Call", sub: "The 8-step structure every call follows" },
  2: { x: -880, y: 360, title: "Part 2 · Core Principles", sub: "10 key habits from 33 real calls" },
  3: { x: -880, y: -20, title: "Part 3 · Objection & Rejection Playbook", sub: "8 response recipes + reference table" },
  4: { x: 880, y: 60, title: "Part 4 · Phrase Bank", sub: "6 categories · 37 phrases" },
  5: { x: -880, y: -420, title: "Part 5 · Do's and Don'ts", sub: "12 practical pairs" },
  6: { x: 0, y: 0, title: "Part 6 · 33 Real Cold Calls", sub: "33 Calls · 1,208 Lines" },
  7: { x: 880, y: -380, title: "Part 7 · Rejection Drills", sub: "8 practice scenarios (not real calls)" },
  8: { x: 880, y: 470, title: "Part 8 · One-Page Reference", sub: "Quick reference cards linked to the 8 steps" },
};

export const WORLD_W = 2300;
export const WORLD_H = 1550;
export const RING_R = 430;

function shortHeading(title: string, max = 30): string {
  const t = title.replace(/^["”]+|["”]+$/g, "").split(/[,—/]/)[0].trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

export function pillLabelFromHeading(title: string): string {
  const clean = title.replace(/^"|"$/g, "");
  if (clean.startsWith("Rude")) return "Rude / Blunt Rejection";
  const cut = clean.split(/[,—/]/)[0].trim();
  return cut;
}

function buildCallAngles(): Map<number, number> {
  const calls = content.part6.calls;
  const total = calls.reduce((a, c) => a + c.segmentLines, 0);
  const map = new Map<number, number>();
  let acc = 0;
  for (const c of calls) {
    const midRatio = (acc + c.segmentLines / 2) / total;
    map.set(c.num, midRatio * Math.PI * 2);
    acc += c.segmentLines;
  }
  return map;
}

export const callAngle = buildCallAngles();

export function callPosition(num: number): { x: number; y: number } {
  const a = callAngle.get(num) ?? 0;
  return { x: Math.sin(a) * RING_R, y: Math.cos(a) * RING_R };
}

export function buildNodes(): MapNode[] {
  const nodes: MapNode[] = [];
  const add = (n: MapNode) => nodes.push(n);

  for (let p = 1; p <= 8; p++) {
    const r = REGIONS[p];
    add({
      id: `part${p}`, kind: p === 8 ? "part8" : "part", part: p,
      label: r.title, index: 0, x: r.x, y: r.y,
    });
  }

  // Part 1 steps on a gentle arc, left to right
  content.part1.steps.forEach((s, i) => {
    const dx = -350 + i * 100;
    add({
      id: `step${s.n}`, kind: "step", part: 1, label: String(s.n), index: s.n,
      x: dx, y: 400 - (dx * dx) / 2200,
    });
  });
  add({ id: "info1", kind: "info1", part: 1, label: "60-Second Rule · Outcomes", index: 9, x: -560, y: 400 });

  // Part 2 principles fan (document order, top to bottom)
  content.part2.principles.forEach((pr, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    add({
      id: `principle${pr.n}`, kind: "principle", part: 2,
      label: shortHeading(pr.title, 34), index: pr.n,
      x: -925 + col * 90 + row * 4, y: 262 - row * 44,
    });
  });

  // Part 3 recipes stack + reference table node
  content.part3.recipes.forEach((r, i) => {
    const a = (-55 + i * (110 / 7)) * (Math.PI / 180);
    add({
      id: `recipe${r.code}`, kind: "recipe", part: 3,
      label: pillLabelFromHeading(r.title), pillLabel: pillLabelFromHeading(r.title),
      index: i + 1, x: -880 + Math.sin(a) * 140, y: -200 + Math.cos(a) * 140,
    });
  });
  add({ id: "refTable", kind: "refTable", part: 3, label: "Reference table", index: 9, x: -880, y: -410 });

  // Part 4 categories stack
  content.part4.categories.forEach((c, i) => {
    const a = (-50 + i * 20) * (Math.PI / 180);
    add({
      id: `cat${i + 1}`, kind: "phraseCat", part: 4,
      label: c.name, pillLabel: c.name, index: i + 1,
      x: 880 + Math.sin(a) * 130, y: -120 + Math.cos(a) * 130,
    });
  });

  // Part 5 pairs: two columns, document order down then across
  content.part5.pairs.forEach((_, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    add({
      id: `pair${i + 1}`, kind: "pair", part: 5, label: `Pair ${i + 1}`, index: i + 1,
      x: -880 + (col === 0 ? -26 : 26), y: -500 - row * 44,
    });
  });
  add({ id: "notes5", kind: "notes5", part: 5, label: "Notes · Before You Dial", index: 13, x: -690, y: -300 });

  // Part 6 calls on the ring + introduction node
  content.part6.calls.forEach((c) => {
    const pos = callPosition(c.num);
    add({ id: `call${c.num}`, kind: "call", part: 6, label: `C${String(c.num).padStart(2, "0")}`, index: c.num, x: pos.x, y: pos.y });
  });
  add({ id: "callInfo", kind: "callInfo", part: 6, label: "About the calls", index: 0, x: 0, y: -448 });

  // Part 7 drills stack
  content.part7.drills.forEach((d, i) => {
    const a = (-52.5 + i * 15) * (Math.PI / 180);
    add({
      id: `drill${d.code}`, kind: "drill", part: 7,
      label: shortHeading(d.title, 30), index: i + 1,
      x: 880 + Math.sin(a) * 90, y: -560 + Math.cos(a) * 90,
    });
  });

  return nodes;
}

export function normalizeText(s: string): string {
  return s
    .replace(/\\([[\]])/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/"/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function phraseSourceCalls(phrase: string): number[] {
  const needle = normalizeText(phrase);
  if (needle.length < 12) return [];
  const out: number[] = [];
  for (const c of content.part6.calls) {
    const hay = normalizeText(c.blocks.map((b) => b.paras.join(" ")).join(" "));
    if (hay.includes(needle)) out.push(c.num);
  }
  return out;
}

export function recipeCallNumbers(recipeTitleOrFromLine: string): number[] {
  const nums = recipeTitleOrFromLine.match(/\d+/g)?.map(Number) ?? [];
  return [...new Set(nums)].filter((n) => n >= 1 && n <= 33);
}

export function buildLinks(nodes: MapNode[]): MapLink[] {
  const links: MapLink[] = [];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const push = (from: string, to: string, type: MapLink["type"]) => {
    if (byId.has(from) && byId.has(to)) links.push({ from, to, type });
  };

  // Spokes from each part title to its subnodes
  for (const n of nodes) {
    if (n.kind === "part" || n.kind === "part8") continue;
    if (n.part === 6 && n.kind === "call") continue; // ring spokes drawn to center separately
    push(`part${n.part}`, n.id, "spoke");
  }

  // Part 1 step chain
  for (let i = 1; i < 8; i++) push(`step${i}`, `step${i + 1}`, "chain");

  // Document-order sequences (reading paths), drawn faintly.
  for (let i = 1; i < 10; i++) push(`principle${i}`, `principle${i + 1}`, "chain");
  content.part3.recipes.forEach((r, i, arr) => {
    if (i + 1 < arr.length) push(`recipe${r.code}`, `recipe${arr[i + 1].code}`, "chain");
  });
  for (let i = 1; i < 6; i++) push(`cat${i}`, `cat${i + 1}`, "chain");
  content.part7.drills.forEach((d, i, arr) => {
    if (i + 1 < arr.length) push(`drill${d.code}`, `drill${arr[i + 1].code}`, "chain");
  });

  // Part 6 center spokes (position only, drawn faint in renderer via ring)
  for (const c of content.part6.calls) push("part6", `call${c.num}`, "spoke");

  // Part 3 recipe -> linked calls (document From lines + table Call column)
  content.part3.recipes.forEach((r) => {
    for (const num of recipeCallNumbers(r.fromLine)) push(`recipe${r.code}`, `call${num}`, "ref");
  });
  const tableCallNums = new Set<number>();
  content.part3.table.forEach((row) => recipeCallNumbers(row.calls).forEach((n) => tableCallNums.add(n)));
  push("refTable", "part6", "ref");

  // Part 4 category -> calls with exact phrase matches (first match per phrase)
  content.part4.categories.forEach((cat, ci) => {
    const seen = new Set<number>();
    for (const ph of cat.phrases) {
      for (const num of phraseSourceCalls(ph)) {
        if (!seen.has(num)) {
          seen.add(num);
          push(`cat${ci + 1}`, `call${num}`, "phrase");
        }
      }
    }
  });

  // Part 8 -> Part 1 steps
  for (let i = 1; i <= 8; i++) push("part8", `step${i}`, "stepRef");

  return links;
}

export const nodeById = (nodes: MapNode[], id: string) => nodes.find((n) => n.id === id);

export function cycleList(nodes: MapNode[], part: number): MapNode[] {
  const want: NodeKind[] =
    part === 1 ? ["step", "info1"] :
    part === 2 ? ["principle"] :
    part === 3 ? ["recipe", "refTable"] :
    part === 4 ? ["phraseCat"] :
    part === 5 ? ["pair", "notes5"] :
    part === 6 ? ["call"] :
    part === 7 ? ["drill"] : [];
  return nodes
    .filter((n) => n.part === part && want.includes(n.kind))
    .sort((a, b) => a.index - b.index);
}

export function unescapeText(s: string): string {
  return s.replace(/\\([[\]])/g, "$1");
}
