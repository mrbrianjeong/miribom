import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { FortuneInputForm } from "./fortune-input-form";

afterEach(cleanup);

describe("FortuneInputForm 오류 안내", () => {
  test("빈 채로 제출하면 오류를 한곳에 모아 알리고 첫 오류 칸으로 포커스를 옮긴다", () => {
    const onSubmit = vi.fn();
    render(<FortuneInputForm today="2026-12-17" onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole("button", { name: "2027년 운세 보기" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("입력을 확인해 주세요")).toBeInTheDocument();
    const firstInvalid = document.querySelector<HTMLElement>("[aria-invalid=true]");
    expect(firstInvalid).not.toBeNull();
    const focusTarget = firstInvalid!.matches("input,button") ? firstInvalid : firstInvalid!.querySelector("button,input");
    expect(document.activeElement).toBe(focusTarget);
  });

  test("성별만 비어 있으면 성별 선택으로 포커스가 간다", () => {
    render(
      <FortuneInputForm
        today="2026-12-17"
        onSubmit={vi.fn()}
        defaultValues={{ name: "하늘", birthDate: "1990-05-05", birthTimeUnknown: true }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "2027년 운세 보기" }));
    expect(screen.getByText("입력을 확인해 주세요")).toBeInTheDocument();
    expect(screen.getAllByRole("group", { name: "성별" }).some((g) => g.contains(document.activeElement))).toBe(true);
  });
});
