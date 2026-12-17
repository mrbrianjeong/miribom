import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import Home from "@/app/page";

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims: async () => ({ data: null }) } }),
}));

test("로그인 전 홈은 마을 지도, 건물 6곳, 시작 버튼과 재미로 보는 운세 안내를 보여준다", async () => {
  render(await Home());

  expect(screen.getByRole("heading", { level: 1, name: "미리봄 마을" })).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: /카드 0\/\d/ })).toHaveLength(6);
  expect(screen.getByRole("button", { name: /이렇게 즐겨요/ })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /로그인하고 시작하기/ })).toHaveAttribute("href", "/fortune");
  expect(screen.getByText(/재미로 보는 운세예요/)).toBeInTheDocument();
});
