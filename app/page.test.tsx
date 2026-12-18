import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import Home from "@/app/page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));
// jsdom has no WebGL, so the 3D field is stood in for by its gates.
vi.mock("@/components/game/world3d-view", () => ({
  World3DView: ({ names }: { names?: Record<string, string> }) => <ul aria-label="마을 들판">{Object.values(names ?? {}).map((n) => <li key={n}>{n}</li>)}</ul>,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims: async () => ({ data: null }) } }),
}));

test("로그인 전 홈은 여정 지도, 카드 0/22장, 시작 버튼과 재미 안내를 보여준다", async () => {
  render(await Home());

  expect(screen.getByRole("heading", { level: 1, name: "미리봄 운명 여정" })).toBeInTheDocument();
  expect(screen.getByText("타로 카드 0/22장")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /로그인하고 시작하기/ })).toHaveAttribute("href", "/fortune");
  expect(screen.getByRole("link", { name: /도감/ })).toHaveAttribute("href", "/journey/album");
  expect(screen.getByText(/재미로 보는 운세예요/)).toBeInTheDocument();
  // 들판에는 여정의 다섯 목적지가 성문으로 서 있다.
  for (const label of ["성 6층", "옥상", "항구", "광산", "운명의 제단"]) {
    expect(screen.getByText(label)).toBeInTheDocument();
  }
});
