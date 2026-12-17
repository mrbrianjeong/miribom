import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Wordmark } from "./wordmark";

test("읽어 주는 이름은 미리봄이고 보이는 글자는 미리BOM이다", () => {
  const { container } = render(<Wordmark />);
  expect(screen.getByText("미리봄")).toHaveClass("sr-only");
  expect(container.textContent).toContain("미리BOM");
});
