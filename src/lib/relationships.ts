import {
  content,
  phraseSourceCalls,
  recipeCallNumbers,
  unescapeText,
  type MapNode,
  buildNodes,
} from "./model";

export interface RelatedBadge {
  id: string; // node id to open on click
  partLabel: string; // e.g. "P2 · Principle"
  title: string; // concise label e.g. "Authority" or "C11"
  sub?: string;
}

export interface CanvasConnection {
  from: string;
  to: string;
  kind: "call-recipe" | "call-phrase" | "call-principle" | "step-ref" | "part-hub";
  reason: string;
}

// Precompute genuine relationships directly from content.json
interface GraphData {
  nodes: MapNode[];
  nodeMap: Map<string, MapNode>;
  callToRecipes: Map<number, string[]>;
  callToCategories: Map<number, number[]>;
  callToPrinciples: Map<number, number[]>;
  recipeToCalls: Map<string, number[]>;
  categoryToCalls: Map<number, number[]>;
  principleToCalls: Map<number, number[]>;
  connections: CanvasConnection[];
}

function buildGraph(): GraphData {
  const nodes = buildNodes();
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  const callToRecipes = new Map<number, string[]>();
  const callToCategories = new Map<number, number[]>();
  const callToPrinciples = new Map<number, number[]>();
  const recipeToCalls = new Map<string, number[]>();
  const categoryToCalls = new Map<number, number[]>();
  const principleToCalls = new Map<number, number[]>();
  const connections: CanvasConnection[] = [];

  const addToMap = <K, V>(map: Map<K, V[]>, key: K, val: V) => {
    const arr = map.get(key) ?? [];
    if (!arr.includes(val)) arr.push(val);
    map.set(key, arr);
  };

  // Part 3 recipes -> calls
  for (const r of content.part3.recipes) {
    const nums = recipeCallNumbers(r.fromLine);
    recipeToCalls.set(r.code, nums);
    for (const num of nums) {
      addToMap(callToRecipes, num, r.code);
      connections.push({
        from: `recipe${r.code}`,
        to: `call${num}`,
        kind: "call-recipe",
        reason: `Recipe ${r.code} (${unescapeText(r.title)}) is derived from Call ${num}`,
      });
    }
  }

  // Part 4 phrase categories -> calls
  content.part4.categories.forEach((cat, idx) => {
    const catNum = idx + 1;
    const nums = new Set<number>();
    for (const ph of cat.phrases) {
      for (const n of phraseSourceCalls(ph)) {
        nums.add(n);
      }
    }
    const sorted = [...nums].sort((a, b) => a - b);
    categoryToCalls.set(catNum, sorted);
    for (const num of sorted) {
      addToMap(callToCategories, num, catNum);
      connections.push({
        from: `cat${catNum}`,
        to: `call${num}`,
        kind: "call-phrase",
        reason: `${cat.name} phrases appear verbatim in Call ${num}`,
      });
    }
  });

  // Part 2 principles -> calls (via verbatim quoted lines >= 12 chars)
  for (const pr of content.part2.principles) {
    const quoted = pr.paras.flatMap((p) => [...p.matchAll(/"([^"]{12,})"/g)].map((m) => m[1]));
    const nums = new Set<number>();
    for (const q of quoted) {
      for (const n of phraseSourceCalls(q)) nums.add(n);
    }
    const sorted = [...nums].sort((a, b) => a - b);
    principleToCalls.set(pr.n, sorted);
    for (const num of sorted) {
      addToMap(callToPrinciples, num, pr.n);
      connections.push({
        from: `principle${pr.n}`,
        to: `call${num}`,
        kind: "call-principle",
        reason: `Principle ${pr.n} quotes Call ${num}`,
      });
    }
  }

  // Part 8 -> Part 1 steps
  for (let s = 1; s <= 8; s++) {
    connections.push({
      from: "part8",
      to: `step${s}`,
      kind: "step-ref",
      reason: `One-Page Reference links directly to Step ${s}`,
    });
  }

  return {
    nodes,
    nodeMap,
    callToRecipes,
    callToCategories,
    callToPrinciples,
    recipeToCalls,
    categoryToCalls,
    principleToCalls,
    connections,
  };
}

export const GRAPH = buildGraph();

export function getRelatedForNode(nodeId: string): RelatedBadge[] {
  const badges: RelatedBadge[] = [];

  if (nodeId.startsWith("call") && nodeId !== "callInfo") {
    const num = Number(nodeId.replace("call", ""));
    const principles = GRAPH.callToPrinciples.get(num) ?? [];
    for (const pNum of principles) {
      const pr = content.part2.principles[pNum - 1];
      if (pr) {
        badges.push({
          id: `principle${pNum}`,
          partLabel: `P2 · Principle ${pNum}`,
          title: unescapeText(pr.title),
        });
      }
    }

    const recipes = GRAPH.callToRecipes.get(num) ?? [];
    for (const code of recipes) {
      const r = content.part3.recipes.find((x) => x.code === code);
      if (r) {
        badges.push({
          id: `recipe${code}`,
          partLabel: `P3 · Objection ${code}`,
          title: unescapeText(r.title).replace(/^"|"$/g, ""),
        });
      }
    }

    const cats = GRAPH.callToCategories.get(num) ?? [];
    for (const cNum of cats) {
      const cat = content.part4.categories[cNum - 1];
      if (cat) {
        badges.push({
          id: `cat${cNum}`,
          partLabel: "P4 · Phrase Bank",
          title: cat.name,
        });
      }
    }
    return badges;
  }

  if (nodeId.startsWith("principle")) {
    const pNum = Number(nodeId.replace("principle", ""));
    const calls = GRAPH.principleToCalls.get(pNum) ?? [];
    for (const num of calls) {
      const c = content.part6.calls[num - 1];
      if (c) {
        badges.push({
          id: `call${num}`,
          partLabel: `P6 · C${String(num).padStart(2, "0")}`,
          title: c.title,
        });
      }
    }
  }

  if (nodeId.startsWith("recipe")) {
    const code = nodeId.replace("recipe", "");
    const calls = GRAPH.recipeToCalls.get(code) ?? [];
    for (const num of calls) {
      const c = content.part6.calls[num - 1];
      if (c) {
        badges.push({
          id: `call${num}`,
          partLabel: `P6 · C${String(num).padStart(2, "0")}`,
          title: c.title,
        });
      }
    }
  }

  if (nodeId.startsWith("cat")) {
    const cNum = Number(nodeId.replace("cat", ""));
    const calls = GRAPH.categoryToCalls.get(cNum) ?? [];
    for (const num of calls) {
      const c = content.part6.calls[num - 1];
      if (c) {
        badges.push({
          id: `call${num}`,
          partLabel: `P6 · C${String(num).padStart(2, "0")}`,
          title: c.title,
        });
      }
    }
  }

  if (nodeId.startsWith("step")) {
    badges.push({
      id: "part8",
      partLabel: "P8 · Reference",
      title: "One-Page Reference Card",
    });
  }

  if (nodeId === "part8") {
    for (let s = 1; s <= 8; s++) {
      const st = content.part1.steps[s - 1];
      if (st) {
        badges.push({
          id: `step${s}`,
          partLabel: `P1 · Step ${s}`,
          title: unescapeText(st.do),
        });
      }
    }
  }

  return badges;
}

export interface SearchEntry {
  id: string;
  part: number;
  kindLabel: string;
  title: string;
  subtitle: string;
  searchText: string;
  badge?: string;
}

function buildSearchIndex(): SearchEntry[] {
  const entries: SearchEntry[] = [];

  content.part1.steps.forEach((s) => {
    entries.push({
      id: `step${s.n}`,
      part: 1,
      kindLabel: `Part 1 · Step ${s.n}`,
      title: unescapeText(s.do),
      subtitle: unescapeText(s.sounds),
      searchText: `part 1 anatomy step ${s.n} ${s.do} ${s.sounds}`.toLowerCase(),
    });
  });

  content.part2.principles.forEach((p) => {
    const body = p.paras.join(" ");
    entries.push({
      id: `principle${p.n}`,
      part: 2,
      kindLabel: `Part 2 · Principle ${p.n}`,
      title: unescapeText(p.title),
      subtitle: unescapeText(p.paras[0] ?? "").slice(0, 120),
      searchText: `part 2 principle ${p.n} ${p.title} ${body}`.toLowerCase(),
    });
  });

  content.part3.recipes.forEach((r) => {
    const body = r.steps.map((st) => `${st.label} ${st.paras.join(" ")}`).join(" ");
    entries.push({
      id: `recipe${r.code}`,
      part: 3,
      kindLabel: `Part 3 · Recipe ${r.code}`,
      title: unescapeText(r.title),
      subtitle: unescapeText(r.fromLine),
      searchText: `part 3 objection recipe ${r.code} ${r.title} ${r.fromLine} ${body}`.toLowerCase(),
    });
  });
  entries.push({
    id: "refTable",
    part: 3,
    kindLabel: "Part 3 · Reference Table",
    title: "Objection & Rejection Reference Table (13 Rows)",
    subtitle: "Quick lookup: What you hear → What to do → Key line → Calls",
    searchText: `part 3 reference table ${content.part3.table.map((t) => `${t.hear} ${t.do} ${t.keyLine}`).join(" ")}`.toLowerCase(),
  });

  content.part4.categories.forEach((c, i) => {
    entries.push({
      id: `cat${i + 1}`,
      part: 4,
      kindLabel: `Part 4 · ${c.name}`,
      title: `${c.name} (${c.phrases.length} phrases)`,
      subtitle: unescapeText(c.phrases[0] ?? ""),
      searchText: `part 4 phrase bank ${c.name} ${c.phrases.join(" ")}`.toLowerCase(),
    });
  });

  content.part5.pairs.forEach((p, i) => {
    entries.push({
      id: `pair${i + 1}`,
      part: 5,
      kindLabel: `Part 5 · Pair ${i + 1}`,
      title: `Do: ${unescapeText(p.do)}`,
      subtitle: `Don't: ${unescapeText(p.dont)}`,
      searchText: `part 5 do dont pair ${i + 1} ${p.do} ${p.dont}`.toLowerCase(),
    });
  });

  content.part6.calls.forEach((c) => {
    const code = `C${String(c.num).padStart(2, "0")}`;
    const dialogue = c.blocks.map((b) => b.paras.join(" ")).join(" ");
    entries.push({
      id: `call${c.num}`,
      part: 6,
      kindLabel: `Part 6 · ${code}`,
      title: c.title,
      subtitle: unescapeText(c.useItWhen),
      badge: "Real Call",
      searchText: `part 6 call ${c.num} ${code} ${c.title} ${c.useItWhen} ${c.endState} ${dialogue}`.toLowerCase(),
    });
  });

  content.part7.drills.forEach((d) => {
    const body = d.blocks.map((b) => b.paras.join(" ")).join(" ");
    entries.push({
      id: `drill${d.code}`,
      part: 7,
      kindLabel: `Part 7 · Drill ${d.code}`,
      title: unescapeText(d.title),
      subtitle: unescapeText(d.blocks[0]?.paras[0] ?? ""),
      badge: "NEW PRACTICE TEXT",
      searchText: `part 7 drill ${d.code} ${d.title} ${body}`.toLowerCase(),
    });
  });

  entries.push({
    id: "part8",
    part: 8,
    kindLabel: "Part 8 · One-Page Reference",
    title: "One-Page Reference Card",
    subtitle: "8 steps, 8 objection responses, and 8 core rules",
    searchText: `part 8 one page reference ${content.part8.steps.join(" ")} ${content.part8.rules.join(" ")}`.toLowerCase(),
  });

  return entries;
}

export const SEARCH_INDEX: SearchEntry[] = buildSearchIndex();
