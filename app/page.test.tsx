import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Home from "@/app/page";

test("홈 화면은 신년 운세 소개와 운세 보기 링크를 보여준다", () => {
  render(<Home />);

  expect(screen.getByRole("heading", { level: 1, name: /신년 운세, 미리봄/ })).toBeInTheDocument();
  const links = screen.getAllByRole("link", { name: /운세 보/ });
  expect(links.length).toBeGreaterThanOrEqual(2);
  for (const link of links) expect(link).toHaveAttribute("href", "/fortune");
  expect(screen.getByText("재미로 보는 운세")).toBeInTheDocument();
});
