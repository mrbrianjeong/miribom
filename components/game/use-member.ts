"use client";

import { useCallback, useSyncExternalStore } from "react";

import { type MemberId, MEMBER_STORAGE_KEY, isMemberId } from "./member";

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const read = (): MemberId | null => {
  try {
    const v = window.localStorage.getItem(MEMBER_STORAGE_KEY);
    return isMemberId(v) ? v : null;
  } catch {
    return null;
  }
};

/** The member you walk as, kept in this browser only. null until one is picked (server render is always null). */
export function useMember(): [MemberId | null, (id: MemberId) => void] {
  const member = useSyncExternalStore(subscribe, read, () => null);
  const set = useCallback((id: MemberId) => {
    try {
      window.localStorage.setItem(MEMBER_STORAGE_KEY, id);
    } catch {
      /* private mode: the choice just lasts until reload */
    }
    listeners.forEach((l) => l());
  }, []);
  return [member, set];
}
