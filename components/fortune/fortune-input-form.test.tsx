import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { FortuneInputForm } from "./fortune-input-form";

afterEach(cleanup);

const next = () => fireEvent.click(screen.getByRole("button", { name: /다음/ }));

describe("FortuneInputForm 단계별 입력", () => {
  test("빈 채로 다음을 누르면 그 화면에서 막고, 이름 칸으로 포커스를 옮긴다", () => {
    const onSubmit = vi.fn();
    render(<FortuneInputForm today="2026-12-17" onSubmit={onSubmit} />);

    next();

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("1/3")).toBeInTheDocument();
    const firstInvalid = document.querySelector<HTMLElement>("[aria-invalid=true]");
    expect(firstInvalid).not.toBeNull();
    const focusTarget = firstInvalid!.matches("input,button") ? firstInvalid : firstInvalid!.querySelector("button,input");
    expect(document.activeElement).toBe(focusTarget);
  });

  test("성별만 비어 있으면 성별 선택에서 막힌다", () => {
    render(
      <FortuneInputForm
        today="2026-12-17"
        onSubmit={vi.fn()}
        defaultValues={{ name: "하늘", birthDate: "1990-05-05", birthTimeUnknown: true }}
      />,
    );
    next();
    expect(screen.getByText("1/3")).toBeInTheDocument();
    expect(screen.getAllByRole("group", { name: "성별" }).some((g) => g.contains(document.activeElement))).toBe(true);
  });

  test("모두 채우면 세 화면을 거쳐 마지막에 운세 보기가 나오고, 제출하면 입력값이 넘어간다", () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <FortuneInputForm
        today="2026-12-17"
        onSubmit={onSubmit}
        defaultValues={{ name: "하늘", gender: "여", birthDate: "1990-05-05", birthTimeUnknown: true }}
      />,
    );
    expect(screen.queryByRole("button", { name: "2027년 운세 보기" })).not.toBeInTheDocument();
    next();
    expect(screen.getByText("2/3")).toBeInTheDocument();
    next();
    expect(screen.getByText("3/3")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "2027년 운세 보기" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  test("이전을 누르면 앞 화면으로 돌아가고 입력은 그대로다", () => {
    render(<FortuneInputForm today="2026-12-17" onSubmit={vi.fn()} defaultValues={{ name: "하늘", gender: "남", birthDate: "1990-05-05" }} />);
    next();
    fireEvent.click(screen.getByRole("button", { name: /이전/ }));
    expect(screen.getByText("1/3")).toBeInTheDocument();
    expect(screen.getByLabelText("이름")).toHaveValue("하늘");
  });
});
