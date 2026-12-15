"use client";
import { useCallback, useEffect, useState } from "react";
import { journalSchema } from "@/lib/validation/trade";
import type { Trade } from "@/types/trading";

export interface Journal {
  balance: number;
  trades: Trade[];
}

const KEY = "tradedesk.journal.v1";
export const parseJournal = (text: string): Journal | null => {
  try {
    const r = journalSchema(2000).safeParse(JSON.parse(text));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
};

/** Browser-only persistence. journal is null until loaded, so server and client render alike. */
export function useJournal() {
  const [journal, setJournal] = useState<Journal | null>(null);
  const [stored, setStored] = useState(true);

  useEffect(() => {
    let found: Journal | null = null;
    try {
      const text = localStorage.getItem(KEY);
      if (text) {
        found = parseJournal(text);
        if (!found) localStorage.setItem(`${KEY}.unreadable`, text);
      }
    } catch {
      setStored(false);
    }
    setJournal(found ?? { balance: 10000, trades: [] });
  }, []);

  const save = useCallback((next: Journal) => {
    setJournal(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      setStored(true);
    } catch {
      setStored(false);
    }
  }, []);

  return { journal, save, stored };
}
