import type { CSSProperties } from "react";
import Link from "next/link";
import { cx } from "@/components/ui";

/**
 * Operational chart primitives. One series → one hue. Labels use text inks, never the series colour.
 * Every chart has a visually hidden data table, and a hover/focus readout per mark.
 */

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v) ?? v;
}

export function BarChart({ data, label, unit = "", height = 180, highlightLast = true }: { data: { label: string; value: number; href?: string }[]; label: string; unit?: string; height?: number; highlightLast?: boolean }) {
  const max = niceMax(Math.max(...data.map((d) => d.value), 1));
  const ticks = [0, max / 2, max];
  return (
    <figure className="min-w-0">
      <div className="relative flex gap-3" style={{ height }}>
        <div className="flex w-6 shrink-0 flex-col-reverse justify-between text-right text-[12px] leading-none text-ink-4 tabular" aria-hidden>
          {ticks.map((t) => <span key={t} className="-translate-y-1/2 first:translate-y-1/2">{Math.round(t)}</span>)}
        </div>
        <div className="relative flex-1">
          {ticks.map((t) => <span key={t} className={cx("absolute inset-x-0 h-px", t === 0 ? "bg-line-strong" : "bg-line")} style={{ bottom: `${(t / max) * 100}%` }} aria-hidden />)}
          <div className="absolute inset-0 flex items-end gap-[6%] px-[3%]" aria-hidden>
            {data.map((d, i) => {
              const last = i === data.length - 1;
              return (
                <div key={d.label} className="group relative flex h-full flex-1 items-end justify-center">
                  <span className={cx("pointer-events-none absolute z-10 -translate-y-full whitespace-nowrap rounded bg-[#17212e] px-1.5 py-0.5 text-[12px] text-white opacity-0 transition-opacity group-hover:opacity-100 dark:bg-surface-3 dark:text-ink tabular")} style={{ bottom: `calc(${(d.value / max) * 100}% + 6px)` }}>
                    {d.label}: {d.value}{unit}
                  </span>
                  {highlightLast && last && <span className="absolute text-[12px] font-medium text-ink-2 tabular group-hover:opacity-0" style={{ bottom: `calc(${(d.value / max) * 100}% + 4px)` }}>{d.value}</span>}
                  <span className={cx("animate-grow-y w-full max-w-9 rounded-t-[3px] transition-colors", highlightLast && !last ? "bg-chart-3 group-hover:bg-chart-1" : "bg-chart-1")} style={{ height: `${Math.max((d.value / max) * 100, 0.8)}%`, "--i": i } as CSSProperties} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="ml-9 mt-2 flex gap-[6%] px-[3%] text-center text-[12px] text-ink-3" aria-hidden>
        {data.map((d) => <span key={d.label} className="flex-1">{d.label}</span>)}
      </div>
      <figcaption className="sr-only">
        <table><caption>{label}</caption><tbody>{data.map((d) => <tr key={d.label}><th scope="row">{d.label}</th><td>{d.value}{unit}</td></tr>)}</tbody></table>
      </figcaption>
    </figure>
  );
}

/** Current population of each stage, as a share of all records in the funnel. */
export function Funnel({ stages, label, href }: { stages: { label: string; value: number }[]; label: string; href?: string }) {
  const max = Math.max(...stages.map((s) => s.value), 1);
  const total = stages.reduce((n, s) => n + s.value, 0);
  const body = (
    <ol className="space-y-2.5">
      {stages.map((s, i) => {
        const share = Math.round((s.value / Math.max(total, 1)) * 100);
        return (
          <li key={s.label} className="grid grid-cols-[88px_minmax(0,1fr)_36px_44px] items-center gap-3 text-[14px]" title={`${s.label}: ${s.value}`}>
            <span className="truncate text-ink-2">{s.label}</span>
            <span className="h-2 rounded-r-[3px] bg-surface-2"><span className="animate-grow-x block h-full rounded-r-[3px] bg-chart-1" style={{ width: `${Math.max((s.value / max) * 100, 1)}%`, "--i": i } as CSSProperties} /></span>
            <span className="text-right font-medium text-ink tabular">{s.value}</span>
            <span className="text-right text-xs text-ink-4 tabular">{share}%</span>
          </li>
        );
      })}
    </ol>
  );
  return (
    <figure className="min-w-0">
      <div className="mb-2 grid grid-cols-[88px_minmax(0,1fr)_36px_44px] gap-3 text-[12px] text-ink-4" aria-hidden><span>Stage</span><span /><span className="text-right">Count</span><span className="text-right">Share</span></div>
      {href ? <Link href={href} className="block rounded-md outline-offset-4">{body}</Link> : body}
      <figcaption className="sr-only">{label}</figcaption>
    </figure>
  );
}

/** Thin proportional meter, e.g. course progress or capacity. */
export function Meter({ value, max = 100, label, tone }: { value: number; max?: number; label: string; tone?: "good" | "warn" | "bad" }) {
  const pctv = Math.min(100, Math.max(0, (value / Math.max(max, 1)) * 100));
  return (
    <span className="block h-1 w-full overflow-hidden rounded-full bg-surface-3" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
      <span className={cx("animate-grow-x block h-full rounded-full", tone === "bad" ? "bg-bad" : tone === "warn" ? "bg-warn" : "bg-teal")} style={{ width: `${pctv}%` }} />
    </span>
  );
}
