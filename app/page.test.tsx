import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import Home from "@/app/page";

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims: async () => ({ data: null }) } }),
}));

vi.mock("@/components/game/world3d-view", () => ({ World3DView: () => <div data-testid="world3d" /> }));

test("로그인 전 홈은 3D 들판, 시작 버튼과 재미로 보는 운세 안내를 보여준다", async () => {
  render(await Home());

  expect(screen.getByRole("heading", { level: 1, name: "미리봄 마을" })).toBeInTheDocument();
  expect(screen.getByTestId("world3d")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /이렇게 즐겨요/ })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /로그인하고 시작하기/ })).toHaveAttribute("href", "/fortune");
  expect(screen.getByText(/재미로 보는 운세예요/)).toBeInTheDocument();
});
