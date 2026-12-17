// 풀이 문장 조각의 형태와 작성 도우미.
// docs/decisions/interpretation-content.md: 사람이 승인(approved)한 조각만 사용자에게 노출한다.

import type { Theme } from "../knowledge/themes";

export type AuthorType = "ai_draft" | "human";

/**
 * ai_reviewed: AI가 초안을 쓰고 AI가 1차 검수한 상태. 아직 사용자에게 노출하지 않는다.
 * approved: 사람이 검수해 승인한 상태. 이 상태만 노출한다.
 * rejected: 사람이 반려한 상태.
 */
export type ReviewStatus = "ai_reviewed" | "approved" | "rejected";

export type Fragment = {
  /** 규칙 키. 예: annual.stem.tenGod.정재 */
  key: string;
  theme: Theme | null;
  text: string;
  authorType: AuthorType;
  review: { status: ReviewStatus; by: string };
};

const AI_REVIEWER = "claude (AI 1차 검수)";

/** AI 초안 + AI 1차 검수 상태의 조각을 만든다. 사람이 승인하면 review를 approved로 바꾼다. */
export function draft(key: string, theme: Theme | null, text: string): Fragment {
  return { key, theme, text, authorType: "ai_draft", review: { status: "ai_reviewed", by: AI_REVIEWER } };
}

export function isApproved(fragment: Fragment): boolean {
  return fragment.review.status === "approved";
}
