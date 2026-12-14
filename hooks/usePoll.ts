"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export function usePoll<T>(key: string, fetcher: (signal: AbortSignal, manual: boolean) => Promise<T>, ms: number) {
  const [state, setState] = useState<{ key: string; data: T | null; error: string | null }>({ key, data: null, error: null });
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const fn = useRef(fetcher);
  const manual = useRef(false);
  useEffect(() => {
    fn.current = fetcher;
  });

  useEffect(() => {
    const ctl = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const run = async () => {
      if (!document.hidden) {
        const forced = manual.current;
        manual.current = false;
        setBusy(true);
        try {
          const data = await fn.current(ctl.signal, forced);
          if (ctl.signal.aborted) return;
          setState({ key, data, error: null });
        } catch (e) {
          if (ctl.signal.aborted) return;
          setState((s) => ({ key, data: s.key === key ? s.data : null, error: (e as Error).message }));
        }
        setBusy(false);
      }
      timer = setTimeout(run, document.hidden ? 1000 : ms);
    };
    run();
    return () => {
      ctl.abort();
      clearTimeout(timer);
    };
  }, [key, ms, tick]);

  const reload = useCallback(() => {
    manual.current = true;
    setTick((t) => t + 1);
  }, []);
  const fresh = state.key === key;
  return { data: fresh ? state.data : null, error: fresh ? state.error : null, busy, reload };
}

export async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error ?? `HTTP ${res.status}`);
  return body as T;
}
