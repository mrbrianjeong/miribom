import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, test, vi } from "vitest";

import { getCharacter } from "./characters";
import { PremiumGenerationError } from "./openrouter";
import { runPremiumReading } from "./service";
import { dummyFacts, validAnswer } from "./test-helpers";
import { validateReading } from "./validate";

/**
 * In-memory stand-in for the four SQL functions, following the same rules
 * (supabase/migrations/20261217120000_create_premium_credits.sql).
 */
function fakeDb(granted = 10) {
  const row = { granted, used: 0, token: null as string | null };
  let n = 0;
  const rpc = vi.fn(async (name: string, args?: { p_token?: string }) => {
    if (name === "reserve_premium_credit") {
      if (row.used >= row.granted) return { data: [{ status: "exhausted", token: null, remaining: 0 }], error: null };
      if (row.token) return { data: [{ status: "busy", token: null, remaining: row.granted - row.used }], error: null };
      row.token = `token-${++n}`;
      return { data: [{ status: "ok", token: row.token, remaining: row.granted - row.used }], error: null };
    }
    if (name === "commit_premium_credit") {
      if (row.token !== args?.p_token || row.used >= row.granted) return { data: null, error: null };
      row.used += 1;
      row.token = null;
      return { data: row.granted - row.used, error: null };
    }
    if (name === "release_premium_credit") {
      if (row.token === args?.p_token) row.token = null;
      return { data: null, error: null };
    }
    return { data: null, error: { message: "unknown" } };
  });
  return { row, client: { rpc } as unknown as SupabaseClient };
}

const facts = dummyFacts();
const character = getCharacter("somi");
const ok = async () => {
  const checked = validateReading(validAnswer(), facts, character);
  if (!checked.ok) throw new Error("fixture must validate");
  return { sections: checked.sections, model: "m" };
};

describe("크레딧 소진 동작", () => {
  afterEach(() => vi.restoreAllMocks());

  test("성공하면 한 번 차감하고 남은 횟수를 돌려준다", async () => {
    const db = fakeDb();
    const res = await runPremiumReading({ supabase: db.client, facts, character, generate: ok });
    expect(res).toMatchObject({ status: "ok", source: "ai", remaining: 9, character: { id: "somi" } });
    expect(db.row.used).toBe(1);
  });

  test("LLM이 실패하면 준비된 낭독을 주고, 차감하지 않고 예약을 풀어 준다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const db = fakeDb();
    const res = await runPremiumReading({
      supabase: db.client,
      facts,
      character,
      generate: async () => {
        throw new PremiumGenerationError("upstream");
      },
    });
    expect(res).toMatchObject({ status: "ok", source: "prepared", remaining: 10, character: { id: "somi" } });
    expect(res.status === "ok" && res.sections.flatMap((s) => s.lines).join(" ")).toContain(facts.annual.summary);
    expect(db.row).toMatchObject({ used: 0, token: null });
  });

  test("실패 로그에는 원인 종류만 남고 프롬프트나 출력은 남지 않는다", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await runPremiumReading({
      supabase: fakeDb().client,
      facts,
      character,
      generate: async () => {
        throw new PremiumGenerationError("timeout");
      },
    });
    expect(spy.mock.calls.flat().join(" ")).toBe("[premium] generation failed: timeout");
  });

  test("10회를 쓰면 11번째는 LLM을 부르지 않고 거절한다", async () => {
    const db = fakeDb();
    const generate = vi.fn(ok);
    for (let i = 0; i < 10; i++) {
      expect(await runPremiumReading({ supabase: db.client, facts, character, generate })).toMatchObject({ status: "ok", remaining: 9 - i });
    }
    const eleventh = await runPremiumReading({ supabase: db.client, facts, character, generate });
    expect(eleventh).toEqual({ status: "exhausted" });
    expect(generate).toHaveBeenCalledTimes(10);
    expect(db.row.used).toBe(10);
  });

  test("동시에 두 번 눌러도 마지막 한 번을 두 번 쓰지 못한다", async () => {
    const db = fakeDb(1);
    let release: () => void = () => undefined;
    const slow = () => new Promise<Awaited<ReturnType<typeof ok>>>((resolve) => { release = () => resolve(ok()); });
    const first = runPremiumReading({ supabase: db.client, facts, character, generate: slow });
    await vi.waitFor(() => expect(db.row.token).not.toBeNull());
    const second = await runPremiumReading({ supabase: db.client, facts, character, generate: ok });
    expect(second.status).toBe("busy");
    release();
    expect(await first).toMatchObject({ status: "ok", remaining: 0 });
    expect(db.row.used).toBe(1);
  });

  test("낭독할 문장이 없으면 LLM도 DB도 부르지 않는다", async () => {
    const db = fakeDb();
    const generate = vi.fn(ok);
    expect(await runPremiumReading({ supabase: db.client, facts: null, character, generate })).toEqual({ status: "no-content" });
    expect(generate).not.toHaveBeenCalled();
    expect(db.client.rpc).not.toHaveBeenCalled();
  });
});
