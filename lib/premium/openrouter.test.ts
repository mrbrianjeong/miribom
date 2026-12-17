import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { getCharacter } from "./characters";
import {
  DEFAULT_MODEL_CANDIDATES,
  type ModelInfo,
  PremiumGenerationError,
  generateReading,
  pickCandidates,
  resetModelListCache,
} from "./openrouter";
import { dummyFacts, validAnswer } from "./test-helpers";

const free = (id: string, extra: Partial<ModelInfo> = {}): ModelInfo => ({
  id,
  context_length: 262144,
  created: 1,
  pricing: { prompt: "0", completion: "0" },
  architecture: { output_modalities: ["text"] },
  supported_parameters: ["response_format"],
  ...extra,
});

const LIST: ModelInfo[] = [
  free("z-ai/glm-5.3:free"),
  free("google/gemma-4-31b-it:free"),
  free("google/gemma-4-26b-a4b-it:free"),
  free("other/newest:free", { created: 999 }),
  free("paid/model", { pricing: { prompt: "0.001", completion: "0.002" } }),
];

describe("모델 선택", () => {
  test("무료이고 목록에 남아 있는 후보를 선호 순서대로 최대 3개 고른다", () => {
    expect(pickCandidates(LIST)).toEqual([...DEFAULT_MODEL_CANDIDATES]);
  });

  test("OPENROUTER_MODEL이 있으면 맨 앞에 둔다", () => {
    expect(pickCandidates(LIST, "my/model:free")).toEqual(["my/model:free", DEFAULT_MODEL_CANDIDATES[0], DEFAULT_MODEL_CANDIDATES[1]]);
  });

  test("선호 모델이 사라지면 최근 무료 모델로 채우고 유료 모델은 뺀다", () => {
    const gone = LIST.filter((m) => m.id !== "z-ai/glm-5.3:free" && m.id !== "google/gemma-4-31b-it:free");
    expect(pickCandidates(gone)).toEqual(["google/gemma-4-26b-a4b-it:free", "other/newest:free"]);
  });

  test("유료로 바뀐 선호 모델은 고르지 않는다", () => {
    const paid = LIST.map((m) => (m.id === "z-ai/glm-5.3:free" ? { ...m, pricing: { prompt: "1", completion: "1" } } : m));
    expect(pickCandidates(paid)).not.toContain("z-ai/glm-5.3:free");
  });

  test("목록을 못 받으면 상수 후보를 그대로 쓴다", () => {
    expect(pickCandidates(null)).toEqual([...DEFAULT_MODEL_CANDIDATES]);
  });
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}
const chat = (content: string) => jsonResponse({ choices: [{ message: { content } }] });

function mockFetch(handlers: Record<string, (() => Response)[]>) {
  const calls: { url: string; model?: string }[] = [];
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/models")) return jsonResponse({ data: LIST });
    const model = JSON.parse(String(init?.body)).model as string;
    calls.push({ url, model });
    const next = handlers[model]?.shift();
    return next ? next() : jsonResponse({}, 500);
  });
  return { fn: fn as unknown as typeof fetch, calls };
}

const run = (fetchImpl: typeof fetch, apiKey = "test-key") =>
  generateReading(dummyFacts(), getCharacter("somi"), { apiKey, fetchImpl, sleep: async () => undefined });

describe("생성과 폴백(네트워크는 모킹)", () => {
  beforeEach(resetModelListCache);
  afterEach(() => vi.restoreAllMocks());

  test("첫 모델이 유효한 응답을 주면 바로 쓴다", async () => {
    const { fn, calls } = mockFetch({ "z-ai/glm-5.3:free": [() => chat(validAnswer())] });
    const result = await run(fn);
    expect(result.model).toBe("z-ai/glm-5.3:free");
    expect(calls).toHaveLength(1);
  });

  test("429는 같은 모델에서 한 번 다시 시도한다", async () => {
    const { fn, calls } = mockFetch({ "z-ai/glm-5.3:free": [() => jsonResponse({}, 429), () => chat(validAnswer())] });
    const result = await run(fn);
    expect(result.model).toBe("z-ai/glm-5.3:free");
    expect(calls.map((c) => c.model)).toEqual(["z-ai/glm-5.3:free", "z-ai/glm-5.3:free"]);
  });

  test("재시도도 실패하면 다음 모델로 넘어간다", async () => {
    const { fn, calls } = mockFetch({
      "z-ai/glm-5.3:free": [() => jsonResponse({}, 503), () => jsonResponse({}, 503)],
      "google/gemma-4-31b-it:free": [() => chat(validAnswer())],
    });
    const result = await run(fn);
    expect(result.model).toBe("google/gemma-4-31b-it:free");
    expect(calls).toHaveLength(3);
  });

  test("검증에 실패한 응답은 재시도 없이 다음 모델로 넘어간다", async () => {
    const bad = JSON.stringify({ sections: [{ id: "annual", lines: ["올해 재물운은 87점이에요, 아주 좋아요."] }] });
    const { fn, calls } = mockFetch({
      "z-ai/glm-5.3:free": [() => chat(bad)],
      "google/gemma-4-31b-it:free": [() => chat(validAnswer())],
    });
    const result = await run(fn);
    expect(result.model).toBe("google/gemma-4-31b-it:free");
    expect(calls.map((c) => c.model)).toEqual(["z-ai/glm-5.3:free", "google/gemma-4-31b-it:free"]);
  });

  test("모든 후보가 실패하면 PremiumGenerationError를 던진다", async () => {
    const { fn } = mockFetch({});
    await expect(run(fn)).rejects.toBeInstanceOf(PremiumGenerationError);
  });

  test("키가 없으면 네트워크를 부르지 않고 실패한다", async () => {
    const fn = vi.fn();
    await expect(
      generateReading(dummyFacts(), getCharacter("somi"), { apiKey: undefined, fetchImpl: fn as unknown as typeof fetch }),
    ).rejects.toMatchObject({ kind: "no_key" });
    expect(fn).not.toHaveBeenCalled();
  });

  test("키는 Authorization 헤더로만 나가고 요청 본문에 없다", async () => {
    const seen: { headers?: HeadersInit; body?: string }[] = [];
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).endsWith("/models")) return jsonResponse({ data: LIST });
      seen.push({ headers: init?.headers, body: String(init?.body) });
      return chat(validAnswer());
    }) as typeof fetch;
    await run(fetchImpl, "sk-or-secret-value");
    expect(seen[0].body).not.toContain("sk-or-secret-value");
    expect((seen[0].headers as Record<string, string>).Authorization).toBe("Bearer sk-or-secret-value");
  });
});
