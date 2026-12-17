import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import { buildDummyResult } from "./dummy-result";
import { FortuneResultView } from "./fortune-result-view";

describe("FortuneResultView", () => {
  test("결과는 요약 → 원국 → 보정·대운 → 세운 → 테마 → 월운 → 띠 순서의 탭으로 나뉘고 요약이 먼저 보인다", () => {
    render(<FortuneResultView state={{ status: "ready", result: buildDummyResult(), save: "saved" }} />);

    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["요약", "원국", "보정·대운", "세운", "테마", "월운", "띠"]);
    expect(screen.getByRole("tab", { name: "요약" })).toHaveAttribute("aria-selected", "true");
    // Only the first page is on screen; the rest wait behind the tabs.
    expect(screen.getByRole("heading", { level: 2, name: "사주 원국", hidden: true })).not.toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "원국" }));
    expect(screen.getByRole("heading", { level: 2, name: "사주 원국" })).toBeVisible();
  });

  test("이전·다음 버튼으로 페이지를 한 장씩 넘긴다", () => {
    render(<FortuneResultView state={{ status: "ready", result: buildDummyResult(), save: "saved" }} />);
    expect(screen.getByRole("button", { name: /이전/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /다음/ }));
    expect(screen.getByRole("heading", { level: 2, name: "사주 원국" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /이전/ }));
    expect(screen.getByRole("tab", { name: "요약" })).toHaveAttribute("aria-selected", "true");
  });

  test("재미로 보는 운세 안내, 테마 다섯 개, 월운 열두 개, 세운 근거가 있다", () => {
    render(<FortuneResultView state={{ status: "ready", result: buildDummyResult(), save: "saved" }} />);

    expect(screen.getByText("재미로 보는 운세")).toBeVisible();
    const names = ["연애", "커리어", "재물", "관계", "자기계발"];
    const themes = [...document.querySelectorAll("h3")].map((h) => h.textContent ?? "").filter((t) => names.includes(t));
    expect(themes).toEqual(["연애", "커리어", "재물", "관계", "자기계발"]);
    const monthPages = document.querySelectorAll("[aria-label*='번째 달']");
    expect(monthPages).toHaveLength(4);
    expect([...monthPages].flatMap((p) => [...p.querySelectorAll("li")])).toHaveLength(12);
    expect(screen.getAllByText("일지 午 · 세운 未 육합").length).toBeGreaterThan(0);
    expect(screen.getByText("2027년 날삼재")).toBeInTheDocument();
  });

  test("시간 모름이면 세 기둥과 시주 누락 안내, 서울 기준 보정이 보인다", () => {
    render(
      <FortuneResultView state={{ status: "ready", result: buildDummyResult({ hourKnown: false }), save: "saved" }} />,
    );

    fireEvent.click(screen.getByRole("tab", { name: "원국" }));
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

  test("프리미엄은 마지막 탭이고, 슬롯이 없으면 탭도 없다", () => {
    const { unmount } = render(
      <FortuneResultView
        state={{ status: "ready", result: buildDummyResult(), save: "saved" }}
        premiumSlot={<section aria-label="프리미엄 슬롯" />}
      />,
    );
    const tabs = screen.getAllByRole("tab");
    expect(tabs[tabs.length - 1]).toHaveTextContent("프리미엄");
    fireEvent.click(tabs[tabs.length - 1]);
    expect(screen.getByRole("region", { name: "프리미엄 슬롯" })).toBeVisible();
    unmount();

    render(<FortuneResultView state={{ status: "ready", result: buildDummyResult(), save: "saved" }} />);
    expect(screen.queryByRole("tab", { name: "프리미엄" })).not.toBeInTheDocument();
  });
});
