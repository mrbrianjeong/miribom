import { render, screen, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import { buildDummyResult } from "./dummy-result";
import { FortuneResultView } from "./fortune-result-view";

describe("FortuneResultView", () => {
  test("결과는 원국 → 세운 → 테마 → 월운 → 띠 순서로 한 열에 쌓인다", () => {
    render(<FortuneResultView state={{ status: "ready", result: buildDummyResult(), save: "saved" }} />);

    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    const order = ["사주 원국", "2027년 세운", "테마별 풀이", "12개월 월운", "띠와 삼재"].map((t) => headings.indexOf(t));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  test("재미로 보는 운세 안내, 테마 다섯 개, 월운 열두 개, 세운 근거가 보인다", () => {
    render(<FortuneResultView state={{ status: "ready", result: buildDummyResult(), save: "saved" }} />);

    expect(screen.getByText("재미로 보는 운세")).toBeInTheDocument();
    const themes = within(document.getElementById("themes")!).getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(themes).toEqual(["연애", "커리어", "재물", "관계", "자기계발"]);
    const monthly = document.getElementById("monthly")!;
    expect(within(monthly).getAllByRole("listitem")).toHaveLength(12);
    const annual = document.getElementById("annual")!;
    expect(within(annual).getAllByText("일지 午 · 세운 未 육합").length).toBeGreaterThan(0);
    expect(screen.getByText("2027년 날삼재")).toBeInTheDocument();
  });

  test("시간 모름이면 세 기둥과 시주 누락 안내, 서울 기준 보정이 보인다", () => {
    render(
      <FortuneResultView state={{ status: "ready", result: buildDummyResult({ hourKnown: false }), save: "saved" }} />,
    );

    expect(screen.getByText(/시주 없이 세 기둥/)).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "시주" })).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "일주" })).toBeInTheDocument();
    expect(screen.getByText("출생지 미입력, 서울 기준")).toBeInTheDocument();
  });

  test("계산 중, 계산 실패, 저장 실패, 지인 비저장 상태를 서로 다르게 보여 준다", () => {
    const { unmount: u1 } = render(<FortuneResultView state={{ status: "calculating" }} />);
    expect(screen.getByRole("status")).toHaveTextContent("사주를 계산하고 있어요");
    u1();

    const { unmount: u2 } = render(<FortuneResultView state={{ status: "calc-failed", reason: "역법 오류" }} />);
    expect(screen.getByText("운세를 계산하지 못했어요")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /입력 다시 하기/ })).toHaveAttribute("href", "/fortune");
    u2();

    const { unmount: u3 } = render(
      <FortuneResultView
        state={{ status: "ready", result: buildDummyResult(), save: "failed" }}
        saveRetryHref="/fortune/result"
      />,
    );
    expect(screen.getByText("결과를 저장하지 못했어요")).toBeInTheDocument();
    expect(screen.getByText("사주 원국")).toBeInTheDocument();
    u3();

    render(
      <FortuneResultView
        state={{ status: "ready", result: buildDummyResult({ subject: "acquaintance" }), save: "not-stored" }}
      />,
    );
    expect(screen.getByText(/지인 결과는 저장하지 않아요/)).toBeInTheDocument();
  });

  test("프리미엄 카드는 요약 카드 바로 아래에 놓인다", () => {
    render(
      <FortuneResultView
        state={{ status: "ready", result: buildDummyResult(), save: "saved" }}
        premiumSlot={<section aria-label="프리미엄 슬롯" />}
      />,
    );
    const slot = screen.getByRole("region", { name: "프리미엄 슬롯" });
    expect(slot.previousElementSibling?.textContent).toContain("2027");
  });
});
