"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/app/actions";
import { cx, buttonClass } from "@/components/ui";

type Props = {
  action: (state: ActionState, fd: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
};

/** A form bound to a server action that shows the action's success or error message. */
export function ActionForm({ action, children, className, resetOnSuccess }: Props) {
  // Announce the result through the shell's toaster: the form itself may disappear once the
  // page re-renders (e.g. a "Retry" button on a run that has now completed).
  const [state, formAction] = useActionState(async (prev: ActionState, fd: FormData) => {
    const result = await action(prev, fd);
    if (result) window.dispatchEvent(new CustomEvent("mihe-toast", { detail: result }));
    return result;
  }, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
    </form>
  );
}

export function Submit({ children, variant = "primary", size = "md", className, name, value }: { children: ReactNode; variant?: Parameters<typeof buttonClass>[0]; size?: "sm" | "md"; className?: string; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={cx(buttonClass(variant, size), className)}>
      {children}
    </button>
  );
}

/** Shows action results (success or error) in the corner, announced to screen readers. */
export function Toaster() {
  const [items, setItems] = useState<{ id: number; ok: boolean; message: string }[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ ok: boolean; message: string }>).detail;
      const id = Date.now() + Math.random();
      setItems((xs) => [...xs, { id, ...d }]);
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), d.ok ? 6000 : 10000);
    };
    window.addEventListener("mihe-toast", on);
    return () => window.removeEventListener("mihe-toast", on);
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} role={t.ok ? "status" : "alert"} className={cx("pointer-events-auto rounded-xl border px-4 py-3 text-sm shadow-lg", t.ok ? "border-line bg-surface text-ink" : "border-bad/30 bg-bad-bg text-bad")}>
          <div className="flex items-start gap-3">
            <span className="flex-1">{t.message}</span>
            <button onClick={() => setItems((xs) => xs.filter((x) => x.id !== t.id))} className="text-xs text-ink-3 hover:text-ink" aria-label="Dismiss">✕</button>
          </div>
        </div>
      ))}
    </div>
  );
}
