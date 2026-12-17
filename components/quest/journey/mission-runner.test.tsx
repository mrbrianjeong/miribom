import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { MissionRunner } from "./mission-runner";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

test("없는 미션은 안내와 지도 링크를 보여준다", () => {
  render(<MissionRunner missionId="nope" />);
  expect(screen.getByText("미션을 찾지 못했어요")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "여정 지도로" })).toHaveAttribute("href", "/");
});

test("카탈로그에 있는 미션은 엔진 미션 틀의 안내 화면으로 열린다(없는 모듈은 자리표시)", async () => {
  render(<MissionRunner missionId="m01-ladder" />);
  expect(await screen.findByRole("button", { name: "시작" })).toBeInTheDocument();
});
