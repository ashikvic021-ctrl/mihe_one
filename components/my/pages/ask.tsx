"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { CornerDownLeft, MessageSquare, Send, ShieldCheck } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { PageHeader } from "@/components/my/kit";
import { Button, Input } from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import { answerLocally, suggestedQuestions, type AskReply } from "@/lib/my/ask";

type Msg = { role: "user"; text: string } | ({ role: "assistant" } & AskReply);

export default function AskPage() {
  const { data } = usePortal();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const send = (question: string) => {
    const text = (question || "").trim();
    if (!text) return;
    const reply = answerLocally(text, data);
    setMessages((list) => [...list, { role: "user", text }, { role: "assistant", ...reply }]);
    setInput("");
    window.setTimeout(() => scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" }), 60);
  };
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Support" title="Ask MIHE" description="Answers about your own timetable, fees, results and dates — with the source shown." />
      <div className="rounded-2xl border border-border bg-card shadow-card">
        <div ref={scroller} className="scrollbar-slim max-h-[52vh] space-y-3 overflow-y-auto p-4" aria-live="polite">
          {messages.length === 0 && (
            <div className="py-6 text-center">
              <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-brand-tint text-brand"><MessageSquare aria-hidden="true" className="h-5 w-5" /></span>
              <p className="font-heading text-[15px] font-semibold text-foreground">Ask anything about your studies</p>
              <p className="mx-auto mt-1 max-w-[40ch] text-[13px] text-muted-foreground">MIHE&apos;s assistant explains your own data. It never enrols, withdraws or changes fees for you.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {suggestedQuestions(data).map((q) => (
                  <button key={q} type="button" onClick={() => send(q)} className="rounded-full border border-border px-3 py-1.5 text-[12.5px] text-muted-foreground transition-colors hover:border-brand hover:text-brand">{q}</button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, index) => (
            <div key={index} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed", m.role === "user" ? "bg-brand text-white" : "bg-muted text-foreground")}>
                <p>{m.text}</p>
                {m.role === "assistant" && m.sources.length > 0 && (
                  <p className="mt-1.5 flex items-center gap-1 text-[11.5px] opacity-80"><ShieldCheck aria-hidden="true" className="h-3 w-3" /> Source: {m.sources.join(", ")}</p>
                )}
                {m.role === "assistant" && m.actions.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {m.actions.map((a) => <Button key={a.label} asChild size="sm" variant="outline"><Link href={a.to}>{a.label}</Link></Button>)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2 border-t border-border p-3">
          <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about classes, fees, results or dates" aria-label="Your question" />
          <Button type="submit" disabled={!input.trim()}><Send aria-hidden="true" /> Send</Button>
        </form>
      </div>
      <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground"><CornerDownLeft aria-hidden="true" className="h-3.5 w-3.5" /> Answers come from your record with fixed rules, not a chatbot. Official decisions always go through MIHE staff.</p>
    </div>
  );
}
