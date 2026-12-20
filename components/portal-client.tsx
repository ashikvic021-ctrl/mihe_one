"use client";

import { useMemo, useState, type ReactNode } from "react";
import { QrCode, SlidersHorizontal } from "lucide-react";
import { useStored } from "@/components/use-stored";
import { Dialog } from "@/components/overlays";
import { Button, cx, selectClass } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { wellbeingAction } from "@/app/actions";
import { GRADE_BANDS, earnedSoFar, neededOnRemaining } from "@/lib/portal-rules";

// ───────────────────────── Dashboard customisation ─────────────────────────

export type WidgetInfo = { id: string; title: string; description: string; required?: boolean };
const HIDDEN_KEY = "mihe-me-hidden-widgets";

/** Renders a widget unless the student hid it. Required widgets always render. */
export function WidgetSlot({ id, required, className, children }: { id: string; required?: boolean; className?: string; children: ReactNode }) {
  const [hidden] = useStored(HIDDEN_KEY, "");
  if (!required && hidden.split(",").includes(id)) return null;
  return <div className={cx("min-w-0", className)}>{children}</div>;
}

export function CustomiseDashboard({ widgets }: { widgets: WidgetInfo[] }) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useStored(HIDDEN_KEY, "");
  const [q, setQ] = useState("");
  const list = hidden.split(",").filter(Boolean);
  const toggle = (id: string) => setHidden(list.includes(id) ? list.filter((x) => x !== id).join(",") : [...list, id].join(","));
  const shown = widgets.filter((w) => `${w.title} ${w.description}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}><SlidersHorizontal className="size-4" aria-hidden />Customise</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Customise your dashboard" description="Choose the widgets you see. MIHE keeps the locked ones on every dashboard."
        footer={<><Button variant="ghost" size="sm" onClick={() => setHidden(null)}>Reset to default</Button><Button size="sm" onClick={() => setOpen(false)}>Done</Button></>}>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search widgets" aria-label="Search widgets" className={cx(selectClass, "mb-3")} />
        <ul className="max-h-[50vh] divide-y divide-line overflow-y-auto">
          {shown.map((w) => {
            const on = w.required || !list.includes(w.id);
            return (
              <li key={w.id} className="flex items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] font-medium text-ink">{w.title}</span>
                  <span className="block text-[13px] text-ink-3">{w.description}</span>
                </span>
                {w.required ? <span className="text-[13px] text-ink-3">Required</span> : (
                  <Button variant={on ? "secondary" : "primary"} size="sm" onClick={() => toggle(w.id)} aria-label={`${on ? "Remove" : "Add"} ${w.title}`}>{on ? "Remove" : "Add"}</Button>
                )}
              </li>
            );
          })}
        </ul>
      </Dialog>
    </>
  );
}

// ───────────────────────── What-if calculator ─────────────────────────

export function WhatIf({ units }: { units: { code: string; name: string; items: { title: string; weight: number; mark: number | null }[] }[] }) {
  const [code, setCode] = useState(units[0]?.code ?? "");
  const unit = units.find((u) => u.code === code) ?? units[0];
  const rows = useMemo(() => (unit ? GRADE_BANDS.map((b) => ({ ...b, need: neededOnRemaining(unit.items, b.min) })) : []), [unit]);
  if (!unit) return <p className="text-[14px] text-ink-3">No enrolled units this trimester.</p>;
  const remaining = unit.items.filter((i) => i.mark === null).reduce((n, i) => n + i.weight, 0);
  return (
    <div>
      <label htmlFor="whatif-unit" className="mb-1 block text-[13.5px] font-medium text-ink-2">Unit</label>
      <select id="whatif-unit" value={unit.code} onChange={(e) => setCode(e.target.value)} className={selectClass}>
        {units.map((u) => <option key={u.code} value={u.code}>{u.code} {u.name}</option>)}
      </select>
      <p className="mt-3 text-[14px] text-ink-2">
        You have <strong className="tabular">{earnedSoFar(unit.items)}</strong> marks so far, with <strong className="tabular">{remaining}%</strong> of the unit still to come.
      </p>
      <ul className="mt-3 divide-y divide-line rounded-xl border border-line" aria-live="polite">
        {rows.map((r) => (
          <li key={r.grade} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[14px]">
            <span className="text-ink">{r.label} <span className="text-ink-3">({r.min}+)</span></span>
            <span className={cx("tabular font-medium", r.need === null ? "text-ink-3" : r.need > 100 ? "text-bad" : r.need <= 50 ? "text-good" : "text-ink")}>
              {r.need === null ? "All marked" : r.need > 100 ? "Out of reach" : r.need === 0 ? "Already there" : `Average ${r.need}% needed`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ───────────────────────── Wellbeing check-in ─────────────────────────

const MOODS = [
  { v: 1, face: "😣", label: "Struggling" }, { v: 2, face: "😕", label: "Not great" }, { v: 3, face: "😐", label: "Okay" },
  { v: 4, face: "🙂", label: "Good" }, { v: 5, face: "😄", label: "Great" },
];
export function MoodCheckin({ last }: { last: number | null }) {
  return (
    <ActionForm action={wellbeingAction}>
      <p className="mb-3 text-[14px] text-ink-2">How are you going this week? Only you can see your answers.</p>
      <div className="flex justify-between gap-1.5" role="group" aria-label="Choose your mood">
        {MOODS.map((m) => (
          <button key={m.v} type="submit" name="mood" value={m.v} aria-label={m.label} title={m.label}
            className={cx("grid h-12 flex-1 place-items-center rounded-xl border text-[22px] transition-transform hover:-translate-y-0.5 hover:border-teal",
              last === m.v ? "border-teal bg-teal-soft" : "border-line bg-surface")}>
            <span aria-hidden>{m.face}</span>
          </button>
        ))}
      </div>
      {last && <p className="mt-2 text-[12.5px] text-ink-3">Last check-in: {MOODS[last - 1].label}</p>}
    </ActionForm>
  );
}

// ───────────────────────── Digital ID ─────────────────────────

/** A decorative, deterministic pattern standing in for the real event-pass QR code. */
function PassPattern({ seed, size = 112 }: { seed: string; size?: number }) {
  const cells = 21;
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const bits: boolean[] = [];
  for (let i = 0; i < cells * cells; i++) { h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; bits.push((h & 1) === 1); }
  const finder = (x: number, y: number) => [[0, 0], [cells - 7, 0], [0, cells - 7]].some(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
  const finderOn = (x: number, y: number) => {
    const [fx, fy] = [[0, 0], [cells - 7, 0], [0, cells - 7]].find(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7)!;
    const dx = x - fx, dy = y - fy;
    return dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
  };
  const s = size / cells;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="rounded bg-white p-1">
      {bits.map((b, i) => {
        const x = i % cells, y = Math.floor(i / cells);
        const on = finder(x, y) ? finderOn(x, y) : b;
        return on ? <rect key={i} x={x * s} y={y * s} width={s} height={s} fill="#0E2140" /> : null;
      })}
    </svg>
  );
}

export function DigitalId({ name, id, programme, campus, expires }: { name: string; id: string; programme: string; campus: string; expires: string }) {
  const [open, setOpen] = useState(false);
  const card = (big: boolean) => (
    <div className={cx("relative overflow-hidden rounded-2xl bg-navy text-white", big ? "p-6" : "p-4")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/70">MIHE student</p>
          <p className={cx("mt-1 truncate font-semibold", big ? "text-[22px]" : "text-[17px]")}>{name}</p>
          <p className="mt-0.5 font-mono text-[13px] text-white/85">{id}</p>
          <p className="mt-2 text-[12.5px] leading-snug text-white/75">{programme}<br />{campus} · Valid to {expires}</p>
        </div>
        <PassPattern seed={id} size={big ? 148 : 84} />
      </div>
      <p className="mt-3 text-[11px] text-white/60">Demo card. Not valid for entry.</p>
    </div>
  );
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="block w-full rounded-2xl text-left transition-transform hover:-translate-y-0.5" aria-label="Open your digital ID full screen">{card(false)}</button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Digital ID" description="Show this card at events and on campus.">
        {card(true)}
        <p className="mt-3 flex items-center gap-1.5 text-[13px] text-ink-3"><QrCode className="size-4" aria-hidden />Turn your screen brightness up for scanning.</p>
      </Dialog>
    </>
  );
}
