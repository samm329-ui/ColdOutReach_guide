import { content, unescapeText, type CallItem } from "./model";

/**
 * Objection-first data layer.
 *
 * The canvas used to make people decode a ring of dots before they could read
 * an answer. These cards start from the thing a caller actually hears, then
 * show the line to say, the calls where it really happened, and a short piece
 * of the real transcript. Everything is derived from content.json.
 */

export interface ObjectionCardData {
  id: string;
  tag: string;
  hear: string;
  do: string;
  keyLines: string[];
  calls: number[];
  recipeCode: string | null;
  recipeTitle: string | null;
  recipeNext: string | null;
  searchText: string;
}

export interface ChatLine {
  speaker: string;
  text: string;
  isCaller: boolean;
}

const RECIPE_BY_ROW: (string | null)[] = [
  "A", // busy
  "A", // festival / family time
  null, // no time for content
  null, // never on camera
  "B", // send an email
  "C", // need to think
  "D", // already with an agency
  "E", // heard promises before
  "F", // don't need social media
  "G", // not the right person
  null, // followers aren't converting
  "H", // rude / blunt
  null, // unclear audio
];

const TAG_BY_ROW = [
  "Busy",
  "Time",
  "No time",
  "Camera",
  "Email",
  "Thinking",
  "Agency",
  "Sceptical",
  "Social",
  "Person",
  "Results",
  "Rude",
  "Bad line",
];

function cleanText(value: string): string {
  return unescapeText(value)
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/[“”]+/g, '"')
    .replace(/^"|"$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function splitKeyLines(keyLine: string): string[] {
  const parts = keyLine
    .split(/\s+\/\s+/)
    .map((part) => cleanText(part))
    .filter(Boolean);
  return parts.length > 0 ? parts : [cleanText(keyLine)];
}

export const objectionCards: ObjectionCardData[] = content.part3.table.map((row, index) => {
  const recipeCode = RECIPE_BY_ROW[index] ?? null;
  const recipe = recipeCode
    ? content.part3.recipes.find((item) => item.code === recipeCode) ?? null
    : null;
  const calls = [
    ...new Set(
      (row.calls.match(/\d+/g) ?? []).map(Number).filter((n) => n >= 1 && n <= 99),
    ),
  ];
  const hear = cleanText(row.hear);
  const keyLines = splitKeyLines(row.keyLine);
  const tag = TAG_BY_ROW[index] ?? "Other";
  const nextStep = recipe
    ? recipe.steps[Math.min(2, recipe.steps.length - 1)]?.paras.join(" ") ?? ""
    : "";

  return {
    id: `objection-${index + 1}`,
    tag,
    hear,
    do: cleanText(row.do),
    keyLines,
    calls,
    recipeCode,
    recipeTitle: recipe ? cleanText(recipe.title) : null,
    recipeNext: nextStep ? trimLine(cleanText(nextStep), 250) : null,
    searchText: `${hear} ${row.do} ${keyLines.join(" ")} ${tag} ${recipeCode ?? ""} ${recipe?.title ?? ""} ${calls
      .map((n) => `c${n}`)
      .join(" ")}`.toLowerCase(),
  };
});

export const objectionTags: string[] = [
  ...new Set(objectionCards.map((card) => card.tag)),
];

const STOP_WORDS = new Set([
  "the",
  "and",
  "that",
  "this",
  "with",
  "you",
  "your",
  "for",
  "have",
  "just",
  "they",
  "them",
  "their",
  "what",
  "when",
  "will",
  "would",
  "can",
  "could",
  "about",
  "there",
  "here",
  "from",
  "into",
  "some",
  "more",
  "than",
  "then",
  "also",
  "very",
  "really",
  "right",
  "know",
  "want",
  "need",
  "like",
  "make",
  "much",
  "many",
  "been",
  "were",
  "are",
  "our",
  "out",
  "not",
  "but",
  "all",
  "any",
  "how",
  "why",
  "who",
  "its",
  "it's",
]);

function seedWords(seeds: string[]): string[] {
  const words = seeds
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length >= 4 && !STOP_WORDS.has(word));
  return [...new Set(words)].slice(0, 10);
}

function callSearchText(call: CallItem): string {
  return cleanText(call.blocks.map((block) => block.paras.join(" ")).join(" ")).toLowerCase();
}

function scoreCall(call: CallItem, words: string[]): number {
  const text = callSearchText(call);
  return words.reduce((score, word) => score + (text.includes(word) ? 1 : 0), 0);
}

/** Pick the calls that best match the objection, so the transcript glimpse is
 *  actually about the thing the caller just heard. */
export function rankCallsForSeeds(calls: number[], seeds: string[]): number[] {
  const words = seedWords(seeds);
  return calls
    .map((num) => {
      const call = content.part6.calls.find((item) => item.num === num);
      return { num, score: call ? scoreCall(call, words) : 0 };
    })
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.num);
}

function trimLine(text: string, max = 300): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 120 ? lastSpace : max).trim()}…`;
}

/**
 * A short, real chat window around the most relevant exchange in a call.
 * Returns 3–4 alternating lines, already cleaned and trimmed, so it can be
 * rendered as a tiny chat preview without opening the full transcript.
 */
export function getCallChat(num: number, seeds: string[], maxLines = 3): ChatLine[] {
  const call = content.part6.calls.find((item) => item.num === num);
  if (!call) return [];

  const words = seedWords(seeds);
  let bestIndex = -1;
  let bestScore = 0;

  call.blocks.forEach((block, index) => {
    const text = cleanText(block.paras.join(" ")).toLowerCase();
    const score = words.reduce((total, word) => total + (text.includes(word) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  });

  const start = bestIndex < 0 ? 0 : Math.max(0, bestIndex - 1);
  return call.blocks.slice(start, start + maxLines).map((block) => ({
    speaker: /caller/i.test(block.speaker) ? "You" : "Them",
    text: trimLine(cleanText(block.paras.join(" ")), 240),
    isCaller: /caller/i.test(block.speaker),
  }));
}

export function callTitle(num: number): string {
  const call = content.part6.calls.find((item) => item.num === num);
  return call ? cleanText(call.title) : `Call ${num}`;
}

export const objectionStats = {
  objections: objectionCards.length,
  recipes: content.part3.recipes.length,
  calls: content.part6.calls.length,
};
