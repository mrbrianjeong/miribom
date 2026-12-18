import type { MemberId } from "./member";

export type GameProps = {
  /** The member you walk as; the games draw this character. */
  member: MemberId;
  /** Failed tries so far in this sitting. Games ease up a little as it grows. */
  failedTries: number;
  /** Called once, a moment after the game's own end state has been shown. */
  onFinish: (won: boolean) => void;
};

export type GameId = "flappy" | "catch" | "whack" | "stack";

export type GameInfo = {
  id: GameId;
  name: string;
  emoji: string;
  /** Goal in one line. */
  goal: string;
  /** How to control it with every input. */
  controls: string;
  /** Preferred play-field shape (width / height) on a wide window. A phone always gets the whole screen. */
  aspect: number;
};

export const GAMES: Record<GameId, GameInfo> = {
  flappy: {
    id: "flappy",
    name: "벚꽃길 날기",
    emoji: "🐑",
    goal: "솜이가 벚나무 사이 틈을 지나가요. 정해진 개수를 지나면 카드를 받아요.",
    controls: "화면 누르기, 클릭, Space로 날갯짓해요.",
    aspect: 3 / 4,
  },
  catch: {
    id: "catch",
    name: "별 받기",
    emoji: "✨",
    goal: "떨어지는 보석을 바구니로 받아요. 먹구름을 세 번 받으면 끝나요.",
    controls: "손가락이나 마우스로 끌거나, 방향키(←→)로 움직여요.",
    aspect: 3 / 4,
  },
  whack: {
    id: "whack",
    name: "솜이 잡기",
    emoji: "🔨",
    goal: "구멍에서 튀어나오는 솜이를 25초 안에 정해진 수만큼 눌러요. 먹구름은 누르면 안 돼요.",
    controls: "누르거나 클릭해요. 키보드는 숫자패드 모양의 1~9키(7·8·9가 윗줄)나 Tab과 Enter예요.",
    aspect: 1,
  },
  stack: {
    id: "stack",
    name: "탑 쌓기",
    emoji: "🧱",
    goal: "움직이는 블록을 타이밍 맞춰 멈춰서 탑을 쌓아요. 정해진 층까지 쌓으면 카드를 받아요.",
    controls: "화면 누르기, 클릭, Space로 블록을 놓아요.",
    aspect: 3 / 4,
  },
};
