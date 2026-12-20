"use client";
/** My MIHE building blocks: count-up numbers, empty states, page headers, progress rings, skeletons and status chips. */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/my/utils";
import type { Tone } from "@/lib/my/types";

function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribeMotion, () => window.matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);
}

export function CountUp({ value = 0, decimals = 0, prefix = "", suffix = "", duration = 900 }: { value?: number; decimals?: number; prefix?: string; suffix?: string; duration?: number }) {
  const target = Number(value) || 0;
  const reduced = usePrefersReducedMotion();
  const [display, setDisplay] = useState(0);
  const frame = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const tick = (now: number) => {
      const p = reduced ? 1 : Math.min(1, (now - start) / duration);
      setDisplay(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [target, duration, reduced]);
  return <span className="tnum">{prefix}{display.toFixed(decimals)}{suffix}</span>;
}

export function EmptyState({ icon: Icon, title, children, action, className, compact = false }: { icon?: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode; className?: string; compact?: boolean }) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 text-center", compact ? "px-4 py-6" : "px-6 py-10", className)}>
      {Icon && (
        <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-card text-muted-foreground shadow-sm">
          <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />
        </span>
      )}
      <p className="font-heading text-[15px] font-semibold text-foreground">{title}</p>
      {children && <p className="mt-1 max-w-[34ch] text-[13.5px] leading-relaxed text-muted-foreground">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions, children }: { eyebrow?: string; title: string; description?: React.ReactNode; actions?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-[12px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{eyebrow}</p>}
        <h1 className="font-heading text-[26px] font-semibold leading-tight text-foreground sm:text-[30px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-[70ch] text-[14px] leading-relaxed text-muted-foreground">{description}</p>}
        {children}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function ProgressRing({ value = 0, size = 64, stroke = 7, children, className = "" }: { value?: number; size?: number; stroke?: number; children?: React.ReactNode; className?: string }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const [shown, setShown] = useState(0);
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  useEffect(() => {
    const t = setTimeout(() => setShown(pct), 80);
    return () => clearTimeout(t);
  }, [pct]);
  return (
    <div className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--p-border)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--p-brand)" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={circumference - (circumference * shown) / 100}
          style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1)" }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </div>
  );
}

export function Line({ w = "w-full", h = "h-3", className }: { w?: string; h?: string; className?: string }) {
  return <div className={cn("animate-pulse rounded-full bg-muted", w, h, className)} />;
}

export function RowsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="rounded-xl border border-border bg-card p-4">
          <Line w="w-1/3" />
          <div className="mt-3 space-y-2"><Line w="w-full" h="h-2.5" /><Line w="w-2/3" h="h-2.5" /></div>
        </div>
      ))}
    </div>
  );
}

const TONES: Record<Tone, string> = {
  good: "bg-good-soft text-good",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
  brand: "bg-brand-tint text-brand",
  neutral: "bg-muted text-muted-foreground",
};

export function StatusChip({ tone = "neutral", icon: Icon, children, className, dot = false }: { tone?: Tone; icon?: LucideIcon; children?: React.ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-semibold leading-none", TONES[tone] || TONES.neutral, className)}>
      {dot && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />}
      {Icon && <Icon aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />}
      {children}
    </span>
  );
}

export function statusTone(status: string): Tone {
  switch (status) {
    case "good": case "passed": case "paid": case "completed": case "Decided": case "marked": return "good";
    case "warn": case "upcoming": case "planned": case "In review": case "More information needed": case "due": return "warn";
    case "danger": case "overdue": case "failed": case "At risk": return "danger";
    case "enrolled": case "current": case "Submitted": case "submitted": return "info";
    default: return "neutral";
  }
}

/** Card surface used across My MIHE pages. */
export function Panel({ className, children, ...props }: React.HTMLAttributes<HTMLElement> & { as?: "section" | "div" }) {
  return <section className={cn("rounded-2xl border border-border bg-card p-5 shadow-card", className)} {...props}>{children}</section>;
}

/** Simple bar chart (replaces the Base44 Recharts bars). */
export function MiniBars({ data, height = 74, format = (v: number) => v.toFixed(1), label = "GPA" }: { data: { label: string; value: number }[]; height?: number; format?: (v: number) => string; label?: string }) {
  const max = Math.max(7, ...data.map((d) => d.value));
  return (
    <div className="flex w-full items-end gap-2" style={{ height }} role="img" aria-label={`${label}: ${data.map((d) => `${d.label} ${format(d.value)}`).join(", ")}`}>
      {data.map((d, i) => (
        <div key={d.label} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${d.label}: ${label} ${format(d.value)}`}>
          <div className="relative flex w-full max-w-[26px] flex-1 items-end">
            <div className="animate-grow-y w-full rounded-t" style={{ height: `${(d.value / max) * 100}%`, background: i === data.length - 1 ? "var(--p-brand)" : "color-mix(in srgb, var(--p-brand) 28%, transparent)", ["--i" as string]: i }} />
          </div>
          <span className="truncate text-[10px] text-muted-foreground">{d.label}</span>
        </div>
      ))}
    </div>
  );
}
