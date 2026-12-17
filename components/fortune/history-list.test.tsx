import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import type { FortuneHistoryItem } from "./types";
import { HistoryList } from "./history-list";

const DUMMY_HISTORY: FortuneHistoryItem[] = ["a", "b", "c"].map((id, i) => ({
  id,
  name: "김미리",
  birthSummary: "1995.08.17 양력 · 13:20 · 여",
  year: 2027,
  ganZhi: "丁未",
  zodiacAnimal: "돼지",
  headline: "표현할 기회가 많아지는 해",
  viewedAt: `2026-12-${17 - i}`,
}));

const href = "/fortune/result";

test("기록은 최신순으로 결과 링크와 함께 보이고, 지인은 저장되지 않는다는 안내가 있다", () => {
  render(<HistoryList items={DUMMY_HISTORY} href={href} />);

  // Three per page, so all three fit on the first page.
  const links = screen.getAllByRole("link");
  expect(links).toHaveLength(DUMMY_HISTORY.length);
  expect(links[0]).toHaveAttribute("href", "/fortune/result");
  expect(screen.getByText(/지인·가족 운세는 저장하지 않아서/)).toBeInTheDocument();
});

test("limit보다 기록이 많으면 일부만 보이고 전체 보기 링크가 나온다", () => {
  render(<HistoryList items={DUMMY_HISTORY} href={href} limit={1} allHref="/fortune/history" />);

  expect(screen.getAllByRole("link", { name: /김미리/ })).toHaveLength(1);
  expect(screen.getByRole("link", { name: /기록 전체 보기 \(3\)/ })).toHaveAttribute("href", "/fortune/history");
});

test("기록이 없으면 빈 상태 안내가 보인다", () => {
  render(<HistoryList items={[]} href={href} />);

  expect(screen.getByText("아직 본 운세가 없어요")).toBeInTheDocument();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});

test("기록이 한 화면(세 개)보다 많으면 페이지를 넘겨서 본다", () => {
  const many = [...DUMMY_HISTORY, ...DUMMY_HISTORY.map((h) => ({ ...h, id: `${h.id}2`, name: `${h.name}2` }))];
  render(<HistoryList items={many} href={href} />);

  expect(screen.getAllByRole("link", { name: /김미리/ })).toHaveLength(3);
  fireEvent.click(screen.getByRole("button", { name: /다음/ }));
  expect(screen.getAllByRole("link", { name: /김미리2/ })).toHaveLength(3);
});
