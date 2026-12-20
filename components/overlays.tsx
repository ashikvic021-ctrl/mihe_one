"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { cx } from "@/components/ui";

/** Close on Escape and on a pointer press outside `ref`. */
export function useDismiss(open: boolean, onClose: () => void, ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    const onDown = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("pointerdown", onDown); };
  }, [open, onClose, ref]);
}

/** Keep keyboard focus inside a modal surface and restore it on close. */
function useFocusTrap(open: boolean, ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const focusables = () => Array.from(el?.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])') ?? []);
    (el?.querySelector<HTMLElement>("[data-autofocus]") ?? focusables()[0])?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const f = focusables();
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    el?.addEventListener("keydown", onKey);
    return () => { el?.removeEventListener("keydown", onKey); previous?.focus?.(); };
  }, [open, ref]);
}

// ───────────────────────── Menu ─────────────────────────

export type MenuEntry =
  | { kind: "link"; label: string; href: string; icon?: ReactNode; hint?: string }
  | { kind: "action"; label: string; onSelect: () => void; icon?: ReactNode; hint?: string; danger?: boolean }
  | { kind: "label"; label: string }
  | { kind: "separator" }
  | { kind: "custom"; node: ReactNode };

/** Accessible dropdown menu (button + list). Arrow keys move, Escape closes. */
export function Menu({ trigger, label, entries, align = "end", width = "w-56", triggerClassName }: { trigger: ReactNode; label: string; entries: MenuEntry[]; align?: "start" | "end"; width?: string; triggerClassName?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, ref);
  useEffect(() => { if (open) list.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus(); }, [open]);
  const move = (e: React.KeyboardEvent) => {
    const items = Array.from(list.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
    if (e.key === "Tab") setOpen(false);
  };
  const item = "flex w-full items-center gap-2.5 rounded-[5px] px-2 py-1.5 text-left text-[14px] text-ink outline-none hover:bg-surface-2 focus:bg-surface-2 [&_svg]:size-4 [&_svg]:text-ink-3";
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={id} aria-label={label} onClick={() => setOpen((o) => !o)} className={triggerClassName}>
        {trigger}
      </button>
      {open && (
        <div id={id} ref={list} role="menu" aria-label={label} onKeyDown={move}
          className={cx("animate-pop absolute top-full z-50 mt-1.5 rounded-lg border border-line bg-surface p-1 shadow-pop", width, align === "end" ? "right-0 origin-top-right" : "left-0 origin-top-left")}>
          {entries.map((e, i) => {
            if (e.kind === "separator") return <div key={i} className="my-1 h-px bg-line" role="separator" />;
            if (e.kind === "label") return <p key={i} className="px-2 pb-1 pt-1.5 text-[12px] font-medium uppercase tracking-[0.06em] text-ink-3">{e.label}</p>;
            if (e.kind === "custom") return <div key={i}>{e.node}</div>;
            const inner = <>{e.icon}<span className="flex-1">{e.label}</span>{e.hint && <span className="text-xs text-ink-4">{e.hint}</span>}</>;
            return e.kind === "link"
              ? <Link key={i} role="menuitem" tabIndex={-1} href={e.href} onClick={close} className={item}>{inner}</Link>
              : <button key={i} type="button" role="menuitem" tabIndex={-1} onClick={() => { close(); e.onSelect(); }} className={cx(item, e.danger && "text-bad [&_svg]:text-bad")}>{inner}</button>;
          })}
        </div>
      )}
    </div>
  );
}

// ───────────────────────── Drawer & Dialog ─────────────────────────

/** Side drawer (right for context panels, left for mobile navigation). */
export function Drawer({ open, onClose, side = "right", title, children, width = "w-[min(400px,100vw)]", modal = true, footer }: { open: boolean; onClose: () => void; side?: "left" | "right"; title: ReactNode; children: ReactNode; width?: string; modal?: boolean; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(open && modal, ref);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className={cx("fixed inset-0 z-50", !modal && "pointer-events-none")}>
      {modal && <div className="animate-fade absolute inset-0 bg-[var(--overlay)]" onClick={onClose} aria-hidden />}
      <div ref={ref} role="dialog" aria-modal={modal} aria-label={typeof title === "string" ? title : undefined}
        className={cx("pointer-events-auto absolute inset-y-0 flex flex-col bg-surface", width, side === "right" ? "animate-panel right-0 shadow-panel" : "animate-drawer left-0 border-r border-line")}>
        <div className="flex h-[52px] shrink-0 items-center justify-between gap-3 border-b border-line px-4">
          <div className="min-w-0 text-[15px] font-medium text-ink">{title}</div>
          <button type="button" onClick={onClose} className="grid size-7 place-items-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink" aria-label="Close panel"><X className="size-4" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="shrink-0 border-t border-line">{footer}</div>}
      </div>
    </div>
  );
}

/** Centred modal dialog for confirmations and short forms. */
export function Dialog({ open, onClose, title, description, children, footer }: { open: boolean; onClose: () => void; title: string; description?: ReactNode; children?: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useFocusTrap(open, ref);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[14vh]">
      <div className="animate-fade absolute inset-0 bg-[var(--overlay)]" onClick={onClose} aria-hidden />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} className="animate-pop relative w-full max-w-md rounded-lg border border-line bg-surface shadow-pop">
        <div className="px-5 pb-2 pt-4">
          <h2 id={id} className="text-[16px] font-semibold text-ink">{title}</h2>
          {description && <p className="mt-1 text-[14px] text-ink-3">{description}</p>}
        </div>
        {children && <div className="px-5 py-2">{children}</div>}
        {footer && <div className="flex justify-end gap-2 px-5 pb-4 pt-3">{footer}</div>}
      </div>
    </div>
  );
}
