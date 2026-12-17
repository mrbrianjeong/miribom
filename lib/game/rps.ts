export type Hand = "rock" | "paper" | "scissors";
export const HANDS: readonly Hand[] = ["scissors", "rock", "paper"];
export const HAND_LABEL: Record<Hand, string> = { rock: "바위", paper: "보", scissors: "가위" };
export const HAND_EMOJI: Record<Hand, string> = { rock: "✊", paper: "🖐️", scissors: "✌️" };

export type Outcome = "win" | "lose" | "draw";

const BEATS: Record<Hand, Hand> = { rock: "scissors", scissors: "paper", paper: "rock" };

export function judge(mine: Hand, theirs: Hand): Outcome {
  if (mine === theirs) return "draw";
  return BEATS[mine] === theirs ? "win" : "lose";
}

/** The opponent picks uniformly at random. */
export function opponentHand(roll: number): Hand {
  return HANDS[Math.min(2, Math.floor(roll * 3))];
}

/** Win `RPS_NEED` rounds before losing `RPS_LIVES`. Draws replay. */
export type RpsState = { wins: number; losses: number };
export const RPS_NEED = 2;
export const RPS_LIVES = 2;

export function nextRps(state: RpsState, outcome: Outcome): RpsState & { done: "win" | "lose" | null } {
  const wins = state.wins + (outcome === "win" ? 1 : 0);
  const losses = state.losses + (outcome === "lose" ? 1 : 0);
  return { wins, losses, done: wins >= RPS_NEED ? "win" : losses >= RPS_LIVES ? "lose" : null };
}
