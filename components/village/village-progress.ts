"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";

import { ALL_CARDS, type CardId } from "./village-data";

const STORAGE_KEY = "miribom:village:v1";
const CHANGE_EVENT = "miribom:village-change";

type StoredEntry = { sig: string; cards: CardId[] };
type Store = Record<string, StoredEntry>;

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function parseStore(raw: string | null): Store {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Store) : {};
  } catch {
    return {};
  }
}

/** Short non-reversible tag of the chart, so a changed input starts a fresh collection. */
export function signatureOf(text: string): string {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  return (hash >>> 0).toString(36);
}

export type Collection = {
  collected: ReadonlySet<CardId>;
  collect: (card: CardId) => void;
};

/**
 * Cards the visitor has opened. Decorative progress only: it never touches the
 * fortune values. With a `storageKey` it lives in this browser's localStorage
 * (card ids only, no birth data); without one (acquaintance results) it lasts
 * until the page is left.
 */
export function useCollection(storageKey: string | null, signature: string): Collection {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const [memory, setMemory] = useState<ReadonlySet<CardId>>(new Set());

  const stored = useMemo(() => {
    if (storageKey === null) return null;
    const entry = parseStore(raw)[storageKey];
    if (!entry || entry.sig !== signature) return new Set<CardId>();
    return new Set(entry.cards.filter((card) => ALL_CARDS.includes(card)));
  }, [raw, storageKey, signature]);

  const collect = useCallback(
    (card: CardId) => {
      if (storageKey === null) {
        setMemory((prev) => new Set(prev).add(card));
        return;
      }
      const store = parseStore(readRaw());
      const current = store[storageKey];
      const cards = new Set<CardId>(current && current.sig === signature ? current.cards : []);
      cards.add(card);
      store[storageKey] = { sig: signature, cards: [...cards] };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      } catch {
        // Storage can be unavailable (private mode); progress then lasts for the page only.
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [storageKey, signature],
  );

  return { collected: stored ?? memory, collect };
}
