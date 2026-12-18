import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { PlayScreen } from "./play-screen";

// 게임 캔버스는 jsdom에서 그려지지 않으므로 끝 신호만 보내는 대역으로 바꾼다.
vi.mock("@/components/game/whack-game", () => ({
  WhackGame: ({ failedTries, onFinish }: { failedTries: number; onFinish: (won: boolean) => void }) => (
    <button type="button" onClick={() => onFinish(false)}>
      끝내기 {failedTries}
    </button>
  ),
}));
vi.mock("@/components/game/flappy-game", () => ({ FlappyGame: () => null }));
vi.mock("@/components/game/catch-game", () => ({ CatchGame: () => null }));
vi.mock("@/components/game/stack-game", () => ({ StackGame: () => null }));

afterEach(cleanup);

test("게임 4종이 보이고, 지면 실패 횟수를 올려 다시 할 수 있다", () => {
  render(<PlayScreen />);
  for (const name of ["벚꽃길 날기", "별 받기", "솜이 잡기", "탑 쌓기"]) expect(screen.getByText(new RegExp(name))).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /솜이 잡기/ }));
  fireEvent.click(screen.getByRole("button", { name: "끝내기 0" }));
  expect(screen.getByRole("status")).toHaveTextContent("아쉬워요");

  fireEvent.click(screen.getByRole("button", { name: /다시 하기/ }));
  expect(screen.getByRole("button", { name: "끝내기 1" })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /게임 고르기/ }));
  expect(screen.getByText(/카드는 주지 않는/)).toBeInTheDocument();
});
