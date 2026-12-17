import { randInt, type Rng } from "@/lib/game/rng";
import type { MissionDifficulty } from "@/lib/quest/types";
import { clamp, isEasy } from "./common";

/** M02 오행 책 분류(2F). 책장 순서는 목, 화, 토, 금, 수이고 책의 element도 같은 번호를 쓴다. */
export const ELEMENT_KO = ["목", "화", "토", "금", "수"] as const;

export type Book = { id: number; element: number; y: number };

export type BooksCfg = {
  total: number;
  needCorrect: number;
  /** 책 한 권이 떨어지는 데 걸리는 시간(초). */
  fallSeconds: number;
};

export type BooksState = {
  t: number;
  spawned: number;
  nextSpawnIn: number;
  books: Book[];
  correct: number;
  wrong: number;
  cursor: number;
  status: "playing" | "won" | "lost";
  /** 가장 최근에 판정한 책. 화면 효과용. */
  last?: { element: number; shelf: number; ok: boolean; at: number };
};

export function booksConfig(failures: number, difficulty: MissionDifficulty): BooksCfg {
  const relief = 1 + 0.1 * clamp(failures, 0, 5);
  const easy = isEasy(difficulty) ? 1 / 0.7 : 1;
  return { total: 15, needCorrect: 12, fallSeconds: 4 * relief * easy };
}

/** 동시에 떨어지는 책 수: 처음 5권은 1개씩, 그다음은 2개, 마지막 5권은 3개. */
export function concurrentBooks(spawned: number): number {
  if (spawned < 5) return 1;
  if (spawned < 10) return 2;
  return 3;
}

export function initBooks(): BooksState {
  return { t: 0, spawned: 0, nextSpawnIn: 0.6, books: [], correct: 0, wrong: 0, cursor: 2, status: "playing" };
}

export function setCursor(s: BooksState, shelf: number): BooksState {
  return { ...s, cursor: clamp(shelf, 0, ELEMENT_KO.length - 1) };
}

export function moveCursor(s: BooksState, dir: -1 | 1): BooksState {
  return setCursor(s, s.cursor + dir);
}

export function stepBooks(s: BooksState, dt: number, rng: Rng, cfg: BooksCfg): BooksState {
  if (s.status !== "playing") return s;
  const t = s.t + dt;
  let { spawned, nextSpawnIn, correct, wrong, last } = s;
  const books: Book[] = [];
  for (const b of s.books) {
    const y = b.y + dt / cfg.fallSeconds;
    if (y >= 1) {
      const ok = b.element === s.cursor;
      if (ok) correct += 1;
      else wrong += 1;
      last = { element: b.element, shelf: s.cursor, ok, at: t };
    } else books.push({ ...b, y });
  }
  nextSpawnIn -= dt;
  if (spawned < cfg.total && books.length < concurrentBooks(spawned) && nextSpawnIn <= 0) {
    books.push({ id: spawned, element: randInt(rng, ELEMENT_KO.length), y: 0 });
    spawned += 1;
    nextSpawnIn = cfg.fallSeconds / concurrentBooks(spawned);
  }
  let status: BooksState["status"] = "playing";
  if (wrong > cfg.total - cfg.needCorrect) status = "lost";
  else if (spawned >= cfg.total && books.length === 0) status = correct >= cfg.needCorrect ? "won" : "lost";
  return { ...s, t, spawned, nextSpawnIn, books, correct, wrong, status, last };
}
