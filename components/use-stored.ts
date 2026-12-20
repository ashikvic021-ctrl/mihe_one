"use client";

import { useCallback, useSyncExternalStore } from "react";

/** A string preference kept in localStorage and shared live between components. Server render uses the fallback. */
export function useStored(key: string, fallback: string) {
  const subscribe = useCallback((cb: () => void) => {
    const on = (e: Event) => { if (!(e instanceof CustomEvent) || e.detail === key) cb(); };
    window.addEventListener("mihe-pref", on);
    window.addEventListener("storage", cb);
    return () => { window.removeEventListener("mihe-pref", on); window.removeEventListener("storage", cb); };
  }, [key]);
  const value = useSyncExternalStore(subscribe, () => localStorage.getItem(key) ?? fallback, () => fallback);
  const set = useCallback((v: string | null) => {
    if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, v);
    window.dispatchEvent(new CustomEvent("mihe-pref", { detail: key }));
  }, [key]);
  return [value, set] as const;
}
