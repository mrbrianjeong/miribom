"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const subscribe = () => () => {};

/** 서버 렌더에서는 비워 두고 브라우저에서만 그린다. 미션은 무작위 값으로 시작하므로 하이드레이션 불일치를 막는다. */
export function ClientOnly({ children }: { children: ReactNode }) {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  return ready ? children : null;
}
