import { content, unescapeText, type MapNode } from "./model";
import { GRAPH } from "./relationships";

export type TopTab = "home" | "parts" | "practice" | "library";

export type MobileRoute =
  | { name: "home" }
  | { name: "parts" }
  | { name: "principles" }
  | { name: "reader"; n: number }
  | { name: "calls" }
  | { name: "call"; num: number }
  | { name: "drills"; code?: string; practicing?: boolean }
  | { name: "reference"; card?: number }
  | { name: "anatomy"; step?: number }
  | { name: "objections"; code?: string; refTable?: boolean }
  | { name: "phrases"; cat?: number }
  | { name: "dosdonts"; pair?: number }
  | { name: "generic"; id: string };

export interface ContinueEntry {
  id: string;
  label: string;
  kindLabel: string;
  /** Real reading/completion percentage (0–100) derived from user activity. */
  progress: number;
}

const LAST_KEY = "playbook-mobile-last-v2";
const BOOKMARKS_KEY = "playbook-mobile-bookmarks-v1";
const PROGRESS_KEY = "playbook-mobile-progress-v1";

export function defaultContinueEntry(): ContinueEntry {
  const pr1 = content.part2.principles[0];
  return {
    id: "principle1",
    label: pr1 ? unescapeText(pr1.title) : "Give Them a Reason to Stay in the First Ten Seconds",
    kindLabel: "Principle 01",
    progress: 0,
  };
}

export function readLastContinue(): ContinueEntry | null {
  try {
    const raw = window.localStorage.getItem(LAST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ContinueEntry>;
    if (parsed && typeof parsed.id === "string" && typeof parsed.label === "string") {
      return {
        id: parsed.id,
        label: parsed.label,
        kindLabel: typeof parsed.kindLabel === "string" ? parsed.kindLabel : "Continue",
        progress: typeof parsed.progress === "number" ? Math.max(0, Math.min(100, Math.round(parsed.progress))) : 0,
      };
    }
  } catch {
    /* storage unavailable */
  }
  return null;
}

export function writeLastContinue(entry: ContinueEntry) {
  try {
    window.localStorage.setItem(LAST_KEY, JSON.stringify(entry));
  } catch {
    /* storage unavailable */
  }
}

export function readProgressMap(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "number" && Number.isFinite(v)) {
        out[k] = Math.max(0, Math.min(100, Math.round(v)));
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function writeProgress(id: string, progress: number) {
  try {
    const map = readProgressMap();
    const clamped = Math.max(0, Math.min(100, Math.round(progress)));
    if ((map[id] ?? 0) < clamped) {
      map[id] = clamped;
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
    }
  } catch {
    /* storage unavailable */
  }
}

export function readBookmarks(): string[] {
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function writeBookmarks(ids: string[]) {
  try {
    window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(ids));
  } catch {
    /* storage unavailable */
  }
}

export function kindLabelForNode(node: MapNode): string {
  switch (node.kind) {
    case "call":
      return `Call ${String(node.index).padStart(2, "0")}`;
    case "drill":
      return `Drill ${node.id.replace("drill", "")}`;
    case "step":
      return `Step ${String(node.index).padStart(2, "0")}`;
    case "principle":
      return `Principle ${String(node.index).padStart(2, "0")}`;
    case "recipe":
      return `Recipe ${node.id.replace("recipe", "")}`;
    case "phraseCat":
      return "Phrase Bank";
    case "pair":
      return `Do & Don't ${String(node.index).padStart(2, "0")}`;
    case "part8":
      return "One-Page Reference";
    default:
      return `Part ${String(node.part).padStart(2, "0")}`;
  }
}

export function labelForNode(node: MapNode): string {
  if (node.kind === "call") {
    const call = content.part6.calls[node.index - 1];
    return call ? unescapeText(call.title) : node.label;
  }
  if (node.kind === "principle") {
    const pr = content.part2.principles[node.index - 1];
    return pr ? unescapeText(pr.title) : node.label;
  }
  if (node.kind === "recipe") {
    const r = content.part3.recipes[node.index - 1];
    return r ? unescapeText(r.title) : node.label;
  }
  if (node.kind === "drill") {
    const d = content.part7.drills[node.index - 1];
    return d ? unescapeText(d.title) : node.label;
  }
  if (node.kind === "step") {
    const s = content.part1.steps[node.index - 1];
    return s ? unescapeText(s.do) : node.label;
  }
  return node.label;
}

export function routeForNodeId(id: string): MobileRoute | null {
  const node = GRAPH.nodeMap.get(id);
  if (!node) return null;
  if (id.startsWith("principle")) {
    const n = Number(id.replace("principle", ""));
    return { name: "reader", n: Number.isFinite(n) && n >= 1 ? n : 1 };
  }
  if (id === "part2") return { name: "principles" };
  if (id === "callInfo" || id === "part6") return { name: "calls" };
  if (id.startsWith("call")) {
    const num = Number(id.replace("call", ""));
    return { name: "call", num: Number.isFinite(num) && num >= 1 ? num : 1 };
  }
  if (id === "part7") return { name: "drills" };
  if (id.startsWith("drill")) {
    return { name: "drills", code: id.replace("drill", ""), practicing: true };
  }
  if (id === "part8") return { name: "reference" };
  if (id === "part1" || id === "info1") return { name: "anatomy" };
  if (id.startsWith("step")) {
    const step = Number(id.replace("step", ""));
    return { name: "anatomy", step };
  }
  if (id === "part3") return { name: "objections" };
  if (id === "refTable") return { name: "objections", refTable: true };
  if (id.startsWith("recipe")) return { name: "objections", code: id.replace("recipe", "") };
  if (id === "part4") return { name: "phrases" };
  if (id.startsWith("cat")) {
    const cat = Number(id.replace("cat", ""));
    return { name: "phrases", cat };
  }
  if (id === "part5" || id === "notes5") return { name: "dosdonts" };
  if (id.startsWith("pair")) {
    const pair = Number(id.replace("pair", ""));
    return { name: "dosdonts", pair };
  }
  return { name: "generic", id };
}

export function activeTabForRoute(route: MobileRoute): TopTab {
  switch (route.name) {
    case "home":
      return "home";
    case "parts":
    case "principles":
    case "reader":
    case "anatomy":
    case "objections":
    case "phrases":
    case "dosdonts":
      return "parts";
    case "drills":
      return "practice";
    case "calls":
    case "call":
    case "reference":
    case "generic":
      return "library";
  }
}

export function showBottomNavForRoute(route: MobileRoute): boolean {
  if (route.name === "reader") return false;
  if (route.name === "call") return false;
  if (route.name === "drills" && route.practicing) return false;
  return true;
}
