import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { JourneyMap } from "./journey-map";
import { PROGRESS_KEY } from "./use-journey";

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

test("풀이가 있으면 지금 위치까지 길이 열리고 다음 목적지와 풀이만 보기가 보인다", () => {
  window.localStorage.setItem(PROGRESS_KEY, JSON.stringify({ version: 1, cards: ["fool", "magician", "lovers"], failures: {}, place: "harbor", floor: 6 }));
  render(<JourneyMap access="ready" name="가온" />);

  expect(screen.getByText("타로 카드 3/22장")).toBeInTheDocument();
  expect(screen.getByText("다음 목적지: 광산")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "성 6층" })).toHaveAttribute("href", "/journey/place/castle");
  expect(screen.getByRole("link", { name: "항구 (지금 여기)" })).toHaveAttribute("href", "/journey/place/harbor");
  expect(screen.getByLabelText("광산 (아직 갈 수 없어요)")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /항구로 이어가기/ })).toHaveAttribute("href", "/journey/place/harbor");
  // 카드 수와 상관없이 풀이는 항상 열려 있다.
  expect(screen.getByRole("link", { name: /가온님의 풀이만 보기/ })).toHaveAttribute("href", "/fortune/result");
});

test("카드가 0장이어도 풀이만 보기가 열려 있고 시작 버튼이 보인다", () => {
  render(<JourneyMap access="ready" name="가온" />);
  expect(screen.getByText("타로 카드 0/22장")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "운명 여정 시작" })).toHaveAttribute("href", "/journey/village");
  expect(screen.getByRole("link", { name: /풀이만 보기/ })).toBeInTheDocument();
});

test("생년월일을 입력하지 않았으면 입력 버튼만 보이고 길은 잠긴다", () => {
  render(<JourneyMap access="needs-input" />);
  expect(screen.getByRole("link", { name: "생년월일 입력하기" })).toHaveAttribute("href", "/fortune");
  expect(screen.queryByRole("link", { name: /성 6층/ })).not.toBeInTheDocument();
});
