import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { GUIDE_BY_ID, GUIDES } from "./guides";
import { BUILDING_TAROT, BUILDINGS, CARD_TAROT, MAJOR_ARCANA, tarotSrc } from "./village-data";

const pub = (p: string) => join(process.cwd(), "public", p);

describe("guides", () => {
  it("has unique ids and every image exists", () => {
    expect(new Set(GUIDES.map((g) => g.id)).size).toBe(GUIDES.length);
    for (const g of GUIDES) {
      for (const path of [g.src, g.faces, g.poses]) if (path) expect(existsSync(pub(path)), path).toBe(true);
    }
  });

  it("matches the asset pack: woni library, liv shop, minami observatory, may cafe, zena atelier", () => {
    expect(GUIDE_BY_ID.woni.building).toBe("library");
    expect(GUIDE_BY_ID.liv.building).toBe("shop");
    expect(GUIDE_BY_ID.minami.building).toBe("observatory");
    expect(GUIDE_BY_ID.may.building).toBe("cafe");
    expect(GUIDE_BY_ID.zena.building).toBe("atelier");
  });

  it("is what each building uses", () => {
    for (const b of BUILDINGS) {
      if (b.id === "home") continue;
      expect(GUIDES.find((g) => g.building === b.id)).toBe(b.guide);
    }
  });
});

describe("tarot album", () => {
  it("gives every one of the 22 pictures to exactly one card or building", () => {
    const owners = [...Object.values(CARD_TAROT), ...Object.values(BUILDING_TAROT).flat()];
    expect(owners.length).toBe(MAJOR_ARCANA.length);
    expect(new Set(owners).size).toBe(MAJOR_ARCANA.length);
    for (let no = 0; no < MAJOR_ARCANA.length; no += 1) expect(existsSync(pub(tarotSrc(no))), String(no)).toBe(true);
  });
});
