import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { createProgress, saveProgress } from "@/lib/quest/progress";

import { JourneyMap } from "./journey-map";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

// jsdom has no WebGL: the field is replaced by one button per gate, which is what the real fallback lists too.
vi.mock("@/components/game/world3d-view", () => ({
  World3DView: ({ visited, names, onEnter }: { visited: ReadonlySet<string>; names?: Record<string, string>; onEnter: (id: string) => void }) => (
    <div>
      {["library", "observatory", "market", "garden", "palace"].map((id) => (
        <button key={id} type="button" onClick={() => onEnter(id)}>
          {visited.has(id) ? "✅ " : ""}
          {names?.[id] ?? id}
        </button>
      ))}
    </div>
  ),
}));

beforeEach(() => {
  window.localStorage.clear();
  push.mockClear();
});
afterEach(cleanup);

const CASTLE = ["magician", "high-priestess", "justice", "lovers", "strength", "star"] as const;

test("풀이가 있으면 지나온 성은 체크되고 열린 곳은 들어가진다", async () => {
  saveProgress({ ...createProgress(), cards: [...CASTLE, "chariot"] });
  render(<JourneyMap access="ready" name="가온" />);

  expect(await screen.findByText("타로 카드 7/22장")).toBeInTheDocument();
  expect(screen.getByText("다음 목적지: 항구")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "✅ 성 6층" })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "항구" }));
  expect(push).toHaveBeenCalledWith("/journey/place/harbor");
  expect(screen.getByRole("link", { name: /항구로 이어가기/ })).toHaveAttribute("href", "/journey/place/harbor");
  // 카드 수와 상관없이 풀이는 항상 열려 있다.
  expect(screen.getByRole("link", { name: /가온님의 풀이만 보기/ })).toHaveAttribute("href", "/fortune/result");
});

test("앞선 곳을 못 깼으면 잠긴 문은 이유만 알려 주고 이동하지 않는다", () => {
  render(<JourneyMap access="ready" name="가온" />);
  expect(screen.getByText("타로 카드 0/22장")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "운명 여정 시작" })).toHaveAttribute("href", "/journey/place/castle");

  fireEvent.click(screen.getByRole("button", { name: "광산" }));
  expect(push).not.toHaveBeenCalled();
  expect(screen.getByRole("status")).toHaveTextContent("앞선 곳의 카드를 모아야 열려요");
  expect(screen.getByRole("link", { name: /풀이만 보기/ })).toBeInTheDocument();
});

test("생년월일을 입력하지 않았으면 입력 버튼만 보이고 문은 안내만 한다", () => {
  render(<JourneyMap access="needs-input" />);
  expect(screen.getByRole("link", { name: "생년월일 입력하기" })).toHaveAttribute("href", "/fortune");
  fireEvent.click(screen.getByRole("button", { name: "성 6층" }));
  expect(push).not.toHaveBeenCalled();
  expect(screen.getByRole("status")).toHaveTextContent("먼저 생년월일을 알려 주세요");
});

test("바보 카드를 받기 전에는 출발의 등불 입구가 보이고, 받으면 사라진다", async () => {
  const { unmount } = render(<JourneyMap access="ready" name="가온" />);
  expect(await screen.findByRole("link", { name: "출발의 등불" })).toHaveAttribute("href", "/journey/mission/village-start");
  unmount();

  saveProgress({ ...createProgress(), cards: ["fool"] });
  render(<JourneyMap access="ready" name="가온" />);
  expect(await screen.findByText("타로 카드 1/22장")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "출발의 등불" })).not.toBeInTheDocument();
});

test("로그인한 사람은 홈에서 놀이터로 갈 수 있다", () => {
  render(<JourneyMap access="ready" name="가온" />);
  expect(screen.getByRole("link", { name: "놀이터" })).toHaveAttribute("href", "/journey/play");
});
