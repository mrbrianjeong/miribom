// OpenRouter client for the premium reading. Server only: the key never leaves this module.
//
// - Looks the free model list up right before a call and picks candidates from it.
// - Tries up to three models in order. A transient failure (timeout, 429, 5xx) is retried once on the
//   same model; an invalid answer or a hard error moves on to the next model.
// - Never logs prompts, outputs or response bodies. Errors carry a kind, not content.

import type { StyleCard } from "./characters";
import type { ReadingFacts } from "./facts";
import { type ChatMessage, buildMessages } from "./prompt";
import { type ReadingSection, validateReading } from "./validate";

const API_BASE = "https://openrouter.ai/api/v1";

/**
 * Preferred free models, best Korean first (chosen from the live list on 2026-12-17, see the PR notes):
 * 1. z-ai/glm-5.3:free        newest large GLM, 1M context, structured output, strong multilingual
 * 2. google/gemma-4-31b-it:free  Gemma is strong in Korean, 262k context, JSON mode
 * 3. google/gemma-4-26b-a4b-it:free  same family, lighter and faster
 * Free models disappear without notice, so these are only a starting order; the list is checked first.
 */
export const DEFAULT_MODEL_CANDIDATES = [
  "z-ai/glm-5.3:free",
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
] as const;

export const MAX_CANDIDATES = 3;
export const REQUEST_TIMEOUT_MS = 30_000;
export const LIST_TIMEOUT_MS = 5_000;
export const TOTAL_BUDGET_MS = 80_000;
const MODEL_LIST_TTL_MS = 10 * 60_000;

export type ModelInfo = {
  id: string;
  context_length?: number;
  created?: number;
  pricing?: { prompt?: string; completion?: string };
  architecture?: { output_modalities?: string[] };
  supported_parameters?: string[];
};

export type PremiumFailureKind = "no_key" | "no_models" | "upstream" | "rate_limited" | "timeout" | "invalid_output";

export class PremiumGenerationError extends Error {
  constructor(public readonly kind: PremiumFailureKind) {
    super(kind);
    this.name = "PremiumGenerationError";
  }
}

type Fetch = typeof fetch;

export type GenerateOptions = {
  apiKey: string | undefined;
  /** OPENROUTER_MODEL: tried first when set. */
  modelOverride?: string;
  fetchImpl?: Fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
};

export type GenerateResult = { sections: ReadingSection[]; model: string };

const isFree = (m: ModelInfo) => Number(m.pricing?.prompt) === 0 && Number(m.pricing?.completion) === 0;
const isTextOut = (m: ModelInfo) => (m.architecture?.output_modalities ?? ["text"]).join() === "text";

/** A model that merely exists is not enough: skip tiny or tool-only models when improvising a fallback. */
function looksUsable(m: ModelInfo): boolean {
  return (
    isFree(m) &&
    isTextOut(m) &&
    (m.context_length ?? 0) >= 100_000 &&
    (m.supported_parameters ?? []).includes("response_format") &&
    !/toolcall|flint|lfm|~/.test(m.id)
  );
}

/**
 * Candidate order: override (if set), then the preferred list filtered to free models that still exist,
 * then, only if fewer than MAX_CANDIDATES remain, the newest other usable free models.
 * When the model list could not be fetched, the preferred list is used as is.
 */
export function pickCandidates(models: ModelInfo[] | null, override?: string): string[] {
  const out: string[] = [];
  const add = (id: string) => {
    if (!out.includes(id) && out.length < MAX_CANDIDATES) out.push(id);
  };

  if (override?.trim()) add(override.trim());

  if (models === null) {
    DEFAULT_MODEL_CANDIDATES.forEach(add);
    return out;
  }

  const byId = new Map(models.map((m) => [m.id, m]));
  for (const id of DEFAULT_MODEL_CANDIDATES) {
    const m = byId.get(id);
    if (m && isFree(m)) add(id);
  }
  [...models]
    .filter(looksUsable)
    .sort((a, b) => (b.created ?? 0) - (a.created ?? 0))
    .forEach((m) => add(m.id));
  return out;
}

let cachedList: { at: number; models: ModelInfo[] } | null = null;

async function fetchModelList(fetchImpl: Fetch, now: number): Promise<ModelInfo[] | null> {
  if (cachedList && now - cachedList.at < MODEL_LIST_TTL_MS) return cachedList.models;
  try {
    const res = await fetchImpl(`${API_BASE}/models`, { signal: AbortSignal.timeout(LIST_TIMEOUT_MS) });
    if (!res.ok) return null;
    const body = (await res.json()) as { data?: ModelInfo[] };
    if (!Array.isArray(body.data)) return null;
    cachedList = { at: now, models: body.data };
    return body.data;
  } catch {
    return null;
  }
}

export function resetModelListCache() {
  cachedList = null;
}

type CallOutcome = { ok: true; content: string } | { ok: false; kind: "timeout" | "rate_limited" | "upstream" | "hard" };

async function callModel(
  fetchImpl: Fetch,
  apiKey: string,
  model: string,
  messages: ChatMessage[],
  timeoutMs: number,
): Promise<CallOutcome> {
  try {
    const res = await fetchImpl(`${API_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-Title": "Miribom",
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.6,
        max_tokens: 4000,
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status === 429) return { ok: false, kind: "rate_limited" };
    if (res.status >= 500 || res.status === 408) return { ok: false, kind: "upstream" };
    if (!res.ok) return { ok: false, kind: "hard" };
    const body = (await res.json()) as { choices?: { message?: { content?: unknown } }[]; error?: unknown };
    const content = body.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      // OpenRouter reports some provider errors inside a 200 response.
      return { ok: false, kind: body.error ? "upstream" : "hard" };
    }
    return { ok: true, content };
  } catch (e) {
    const name = (e as { name?: string } | null)?.name;
    return { ok: false, kind: name === "TimeoutError" || name === "AbortError" ? "timeout" : "upstream" };
  }
}

/**
 * Generates and validates one reading. Throws PremiumGenerationError when no model produced a valid one;
 * the caller must not charge a credit then.
 */
export async function generateReading(
  facts: ReadingFacts,
  character: StyleCard,
  options: GenerateOptions,
): Promise<GenerateResult> {
  const { apiKey, modelOverride, fetchImpl = fetch, now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = options;
  if (!apiKey) throw new PremiumGenerationError("no_key");

  const started = now();
  const remainingMs = () => TOTAL_BUDGET_MS - (now() - started);

  const candidates = pickCandidates(await fetchModelList(fetchImpl, started), modelOverride);
  if (candidates.length === 0) throw new PremiumGenerationError("no_models");

  const messages = buildMessages(facts, character);
  let last: PremiumFailureKind = "upstream";

  for (const model of candidates) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (remainingMs() < 5_000) throw new PremiumGenerationError(last);

      const outcome = await callModel(fetchImpl, apiKey, model, messages, Math.min(REQUEST_TIMEOUT_MS, remainingMs()));
      if (outcome.ok) {
        const checked = validateReading(outcome.content, facts, character);
        if (checked.ok) return { sections: checked.sections, model };
        last = "invalid_output";
        break; // an invalid answer is not retried on the same model
      }
      if (outcome.kind === "hard") {
        last = "upstream";
        break;
      }
      last = outcome.kind;
      if (attempt === 0) await sleep(1_000);
    }
  }
  throw new PremiumGenerationError(last);
}
