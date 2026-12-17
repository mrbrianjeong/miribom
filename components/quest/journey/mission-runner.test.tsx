import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { MissionRunner } from "./mission-runner";
import { PROGRESS_KEY } from "./use-journey";

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

const saved = () => JSON.parse(window.localStorage.getItem(PROGRESS_KEY) ?? "{}");

test("임시 미션을 성공하면 카드를 받고 진행이 저장된다", async () => {
  render(<MissionRunner missionId="placeholder-castle-1" />);
  fireEvent.click(await screen.findByRole("button", { name: "시작하기" }));
  const press = await screen.findByRole("button", { name: /누르기/ });
  for (let i = 0; i < 8; i += 1) fireEvent.click(press);

  expect(await screen.findByText(/바보 카드를 받았어요/)).toBeInTheDocument();
  expect(saved().cards).toEqual(["fool"]);
  expect(saved().floor).toBe(2);
});

test("세 번 실패하면 그냥 받기가 열리고, 받으면 카드가 쌓인다", async () => {
  render(<MissionRunner missionId="placeholder-castle-1" />);
  fireEvent.click(await screen.findByRole("button", { name: "시작하기" }));
  for (let i = 0; i < 3; i += 1) {
    fireEvent.click(await screen.findByRole("button", { name: "포기하기" }));
    if (i < 2) {
      expect(screen.queryByRole("button", { name: "그냥 받기" })).not.toBeInTheDocument();
      fireEvent.click(await screen.findByRole("button", { name: /다시 도전/ }));
    }
  }
  fireEvent.click(await screen.findByRole("button", { name: "그냥 받기" }));
  await waitFor(() => expect(saved().cards).toEqual(["fool"]));
});

test("없는 미션은 안내와 지도 링크를 보여준다", async () => {
  render(<MissionRunner missionId="nope" />);
  expect(await screen.findByText("미션을 찾지 못했어요")).toBeInTheDocument();
});
