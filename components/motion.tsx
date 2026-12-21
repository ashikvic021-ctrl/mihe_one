"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Counts a formatted figure up from zero (e.g. "$2,392,700", "47.1%", "376").
 * The final text is always the server's own string; screen readers get it immediately.
 */
export function CountUp({ value, duration = 900 }: { value: string; duration?: number }) {
  const [shown, setShown] = useState(value);
  const ran = useRef(false);
  useEffect(() => {
    const m = value.match(/^([^\d-]*)(-?[\d,]*\.?\d+)(.*)$/);
    if (!m || ran.current || reduced()) return;
    ran.current = true;
    const [, pre, numStr, post] = m;
    const target = Number(numStr.replace(/,/g, ""));
    const decimals = numStr.includes(".") ? numStr.split(".")[1].length : 0;
    const grouped = numStr.includes(",");
    const fmt = (n: number) => pre + (grouped ? n.toLocaleString("en-AU", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : n.toFixed(decimals)) + post;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      setShown(p < 1 ? fmt(target * eased) : value);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <><span className="sr-only">{value}</span><span aria-hidden>{shown}</span></>;
}

/** Keeps a dashboard current: refreshes server data every `seconds` and when the tab regains focus. */
export function LiveRefresh({ seconds = 60, updatedAt }: { seconds?: number; updatedAt: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible") start(() => router.refresh()); };
    const t = setInterval(refresh, seconds * 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", refresh); };
  }, [router, seconds]);
  return (
    <button type="button" onClick={() => start(() => router.refresh())} className="inline-flex items-center gap-1.5 rounded hover:text-ink" title="Refresh now">
      <span className={pending ? "size-1.5 rounded-full bg-warn" : "live-dot size-1.5 rounded-full bg-good"} aria-hidden />
      {pending ? "Refreshing…" : <>Live · updated {updatedAt}</>}
    </button>
  );
}

/** Briefly animates a count badge when its number changes. */
export function BumpCount({ value, className }: { value: number; className?: string }) {
  const [key, setKey] = useState(0);
  const prev = useRef(value);
  useEffect(() => { if (prev.current !== value) { prev.current = value; setKey((k) => k + 1); } }, [value]);
  return <span key={key} className={`inline-block ${className ?? ""} ${key ? "animate-bump" : ""}`}>{value > 99 ? "99+" : value}</span>;
}
