import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import Home from "@/app/page";

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims: async () => ({ data: null }) } }),
}));

test("로그인 전 홈은 마을 지도, 건물 6곳, 시작 안내와 재미로 보는 운세 안내를 보여준다", async () => {
  render(await Home());

  expect(screen.getByRole("heading", { level: 1, name: "미리봄 마을" })).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: /카드 0\/\d/ })).toHaveLength(6);
  expect(screen.getByRole("link", { name: /운세 보러 가기/ })).toHaveAttribute("href", "/fortune");
  expect(screen.getByText("재미로 보는 운세")).toBeInTheDocument();
});
