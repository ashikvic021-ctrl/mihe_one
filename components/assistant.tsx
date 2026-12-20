"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowRight, ArrowUp, Database, ShieldCheck } from "lucide-react";
import { askAction } from "@/app/actions";
import type { Answer } from "@/lib/services/intelligence";
import { cx } from "@/components/ui";

/**
 * MIHE Intelligence conversation. Used full-page and in the shell's side panel.
 * Every answer is labelled by what it is: a fact from a governed record (with its source),
 * or "no governed answer". Stage 1 is level L1 (read and explain): it never takes actions.
 */
export function Assistant({ examples, compact }: { examples: string[]; compact?: boolean }) {
  const [q, setQ] = useState("");
  const [history, setHistory] = useState<{ q: string; a: Answer }[]>([]);
  const [pending, start] = useTransition();
  const submit = (question: string) => {
    if (!question.trim()) return;
    start(async () => {
      const a = await askAction(question);
      setHistory((h) => [...h, { q: question, a }]);
      setQ("");
    });
  };
  const suggestions = examples.slice(0, compact ? 4 : 8);

  return (
    <div className={cx("flex flex-col", compact ? "h-full" : "min-h-[60vh] rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)]")}>
      <div className={cx("flex-1 space-y-5 overflow-y-auto", compact ? "p-4" : "p-6")} aria-live="polite">
        {history.length === 0 && (
          <div>
            <p className="text-[14px] text-ink-2">Ask about operations. Answers come from records your role may see, and each names its source.</p>
            <p className="mb-2 mt-5 text-[12px] font-medium uppercase tracking-[0.06em] text-ink-3">{compact ? "Suggested for this page" : "Try"}</p>
            <ul className="space-y-0.5">
              {suggestions.map((e) => (
                <li key={e}>
                  <button onClick={() => submit(e)} disabled={pending} className="group flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[14px] text-ink-2 hover:bg-surface-2 hover:text-ink disabled:opacity-60">
                    <ArrowRight className="size-3.5 shrink-0 text-ink-5 group-hover:text-teal-strong" aria-hidden />{e}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {history.map((h, i) => (
          <div key={i} className="space-y-2.5">
            <p className="ml-auto w-fit max-w-[85%] rounded-lg bg-surface-2 px-3 py-2 text-[14px] text-ink">{h.q}</p>
            <div className="text-[14px]">
              <p className="mb-1.5 flex items-center gap-1.5 text-[12px] font-medium uppercase tracking-[0.06em] text-ink-3">
                {h.a.source ? <><Database className="size-3" aria-hidden /> From governed records</> : "No governed answer"}
              </p>
              <p className="font-medium text-ink">{h.a.title}</p>
              {h.a.lines.length > 0 && <ul className="mt-1.5 space-y-1 text-ink-2">{h.a.lines.map((l) => <li key={l} className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-ink-4" aria-hidden />{l}</li>)}</ul>}
              {h.a.source && (
                <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                  <span>Source: {h.a.source}</span>
                  {"href" in h.a && h.a.href && <Link href={h.a.href} className="inline-flex items-center gap-1 font-medium text-teal-strong hover:underline">Open records <ArrowRight className="size-3" /></Link>}
                </p>
              )}
            </div>
          </div>
        ))}
        {pending && <div className="space-y-2" aria-label="Working"><span className="skeleton block h-3 w-2/3" /><span className="skeleton block h-3 w-1/2" /></div>}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); submit(q); }} className={cx("border-t border-line", compact ? "p-3" : "p-4")}>
        <div className="flex items-end gap-2 rounded-lg border border-line-strong bg-surface px-3 py-2 focus-within:border-teal focus-within:ring-3 focus-within:ring-teal/15">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about operations…" className="h-7 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-4 focus-visible:outline-none" aria-label="Question" />
          <button disabled={pending || !q.trim()} className="grid size-7 place-items-center rounded-md bg-primary text-on-primary disabled:opacity-40" aria-label="Ask"><ArrowUp className="size-4" /></button>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-3"><ShieldCheck className="size-3" aria-hidden /> Read and explain only. Takes no actions; nothing leaves MIHE ONE.</p>
      </form>
    </div>
  );
}
