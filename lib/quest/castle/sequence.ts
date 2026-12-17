import { randInt, type Rng } from "@/lib/game/rng";
import type { MissionDifficulty } from "@/lib/quest/types";
import { clamp, isEasy, timeStretch } from "./common";

/** M02B 비밀 서가(2F 선택): 불이 켜지는 오행 책장 순서를 기억했다가 그대로 누른다. 책장 번호는 books.ts와 같다(목화토금수). */
export type SeqCfg = { length: number; litSeconds: number; gapSeconds: number; lives: number };

export function sequenceConfig(failures: number, difficulty: MissionDifficulty, reducedMotion: boolean): SeqCfg {
  const stretch = timeStretch(reducedMotion) * (isEasy(difficulty) ? 1.4 : 1);
  return {
    length: Math.max(3, 5 - Math.floor(clamp(failures, 0, 2))),
    litSeconds: 0.7 * stretch,
    gapSeconds: 0.3 * stretch,
    lives: isEasy(difficulty) ? 4 : 3,
  };
}

export type SeqState = {
  seq: number[];
  phase: "show" | "input" | "won" | "lost";
  /** 보여 주는 중: 지금까지 흐른 시간. */
  t: number;
  /** 입력 중: 맞힌 개수. */
  got: number;
  mistakes: number;
  /** 보여 주는 중 지금 켜진 책장(없으면 null). */
  lit: number | null;
};

export function initSeq(rng: Rng, cfg: SeqCfg): SeqState {
  const seq: number[] = [];
  for (let i = 0; i < cfg.length; i += 1) {
    let n = randInt(rng, 5);
    // 같은 책장이 연달아 나오지 않게 한다.
    if (i > 0 && n === seq[i - 1]) n = (n + 1 + randInt(rng, 4)) % 5;
    seq.push(n);
  }
  return { seq, phase: "show", t: -0.6, got: 0, mistakes: 0, lit: null };
}

export function stepSeq(s: SeqState, dt: number, cfg: SeqCfg): SeqState {
  if (s.phase !== "show") return s;
  const t = s.t + dt;
  const slot = cfg.litSeconds + cfg.gapSeconds;
  if (t >= slot * s.seq.length) return { ...s, t, phase: "input", got: 0, lit: null };
  if (t < 0) return { ...s, t, lit: null };
  const i = Math.floor(t / slot);
  return { ...s, t, lit: t - i * slot < cfg.litSeconds ? s.seq[i] : null };
}

/** 책장을 눌렀을 때. 틀리면 목숨이 줄고 처음 순서부터 다시 누른다(순서는 다시 보여 주지 않는다). */
export function pickSeq(s: SeqState, shelf: number, cfg: SeqCfg): SeqState {
  if (s.phase !== "input") return s;
  if (shelf === s.seq[s.got]) {
    const got = s.got + 1;
    return { ...s, got, phase: got >= s.seq.length ? "won" : "input" };
  }
  const mistakes = s.mistakes + 1;
  return mistakes >= cfg.lives ? { ...s, mistakes, phase: "lost" } : { ...s, mistakes, got: 0, phase: "show", t: -0.6, lit: null };
}
