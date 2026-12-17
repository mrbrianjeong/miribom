import { describe, expect, test } from "vitest";

import { BUILDINGS, SOMI } from "@/components/village/village-data";

import { CHARACTER_PACKS, DEFAULT_CHARACTER_ID, getCharacter, isCharacterId, listCharacters } from "./characters";

describe("캐릭터 팩", () => {
  const all = listCharacters();

  test("기본 팩은 마을 안내 캐릭터이고 id와 이름이 중복되지 않는다", () => {
    const guides = [SOMI, ...BUILDINGS.map((b) => b.guide)].map((g) => g.name);
    expect(all.map((c) => c.name).sort()).toEqual([...new Set(guides)].sort());
    expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
    expect(CHARACTER_PACKS).toHaveLength(1);
  });

  test("문체 카드는 예시 대사 5개, 어미, 금지 표현, 고정 호칭을 갖는다", () => {
    for (const c of all) {
      expect(c.examples).toHaveLength(5);
      expect(c.endings.length).toBeGreaterThan(0);
      expect(c.forbidden.length).toBeGreaterThan(0);
      expect(c.address).toBe("당신");
    }
  });

  test("id로 조회하고, 모르는 id는 기본 캐릭터로 돌아간다", () => {
    expect(getCharacter("olli").name).toBe("올리");
    expect(getCharacter("nope").id).toBe(DEFAULT_CHARACTER_ID);
    expect(getCharacter(null).id).toBe(DEFAULT_CHARACTER_ID);
    expect(isCharacterId("tori")).toBe(true);
    expect(isCharacterId("nope")).toBe(false);
  });

  test("새 팩은 목록에 넣기만 하면 조회된다", () => {
    const extra = { id: "x", name: "엑스", characters: [{ ...all[0], id: "x-1", name: "가상" }] };
    expect(getCharacter("x-1", [...CHARACTER_PACKS, extra]).name).toBe("가상");
  });
});
