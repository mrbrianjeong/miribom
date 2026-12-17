export type GameProps = {
  /** Failed tries so far in this sitting. Games ease up a little as it grows. */
  failedTries: number;
  /** Called once, a moment after the game's own end state has been shown. */
  onFinish: (won: boolean) => void;
};

export type GameId = "rps" | "dice" | "ladder" | "run" | "rope" | "redlight";

export type GameInfo = {
  id: GameId;
  name: string;
  emoji: string;
  /** One line shown before starting. Mentions how to play with mouse, touch and keyboard. */
  how: string;
};

export const GAMES: Record<GameId, GameInfo> = {
  rps: { id: "rps", name: "가위바위보", emoji: "✌️", how: "솜이와 겨뤄요. 두 판을 먼저 이기면 카드를 받아요. 비기면 다시 해요." },
  dice: { id: "dice", name: "주사위 던지기", emoji: "🎲", how: "주사위 두 개를 굴려서 눈의 합이 목표 이상이면 성공이에요." },
  ladder: { id: "ladder", name: "사다리 타기", emoji: "🪜", how: "출발할 줄을 골라요. 사다리를 타고 내려가 카드 칸에 닿으면 성공이에요." },
  run: { id: "run", name: "달리기", emoji: "🏃", how: "6초 안에 버튼을 눌러서(클릭, 터치, Space) 결승선까지 달려요." },
  rope: { id: "rope", name: "줄넘기", emoji: "➰", how: "줄이 바닥에 닿기 직전에 점프! 누르거나 터치하거나 Space를 눌러요. 세 번 넘으면 성공이에요." },
  redlight: { id: "redlight", name: "무궁화 꽃이 피었습니다", emoji: "🚦", how: "버튼을 누르고 있는 동안 달려요. 빨간불이 켜지면 바로 손을 떼요(Space도 같아요)." },
};
