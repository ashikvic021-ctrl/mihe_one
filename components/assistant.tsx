"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Sparkles, ArrowUpRight } from "lucide-react";
import { askAction } from "@/app/actions";
import type { Answer } from "@/lib/services/intelligence";
import { inputClass, buttonClass } from "@/components/ui";

export function Assistant({ examples }: { examples: string[] }) {
  const [q, setQ] = useState("");
  const [history, setHistory] = useState<{ q: string; a: Answer }[]>([]);
  const [pending, start] = useTransition();
  const submit = (question: string) => {
    if (!question.trim()) return;
    start(async () => {
      const a = await askAction(question);
      setHistory((h) => [{ q: question, a }, ...h]);
      setQ("");
    });
  };
  return (
    <div className="space-y-4">
      <form onSubmit={(e) => { e.preventDefault(); submit(q); }} className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about operations…" className={inputClass} aria-label="Question" />
        <button disabled={pending} className={buttonClass("primary")}>{pending ? "Thinking…" : "Ask"}</button>
      </form>
      <div className="flex flex-wrap gap-2">
        {examples.map((e) => <button key={e} onClick={() => submit(e)} className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-2 hover:border-teal hover:text-ink">{e}</button>)}
      </div>
      <ul className="space-y-3" aria-live="polite">
        {history.map((h, i) => (
          <li key={i} className="rounded-xl border border-line bg-surface p-4">
            <p className="text-xs text-ink-3">You asked: {h.q}</p>
            <p className="mt-2 flex items-center gap-2 font-medium text-ink"><Sparkles className="size-4 text-teal" />{h.a.title}</p>
            {h.a.lines.length > 0 && <ul className="mt-2 space-y-1 text-sm text-ink-2">{h.a.lines.map((l) => <li key={l}>• {l}</li>)}</ul>}
            {h.a.source && <p className="mt-3 flex items-center gap-3 text-xs text-ink-3">Source: {h.a.source}{"href" in h.a && h.a.href && <Link href={h.a.href} className="inline-flex items-center gap-0.5 font-medium text-teal">Open records <ArrowUpRight className="size-3" /></Link>}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
