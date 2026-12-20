"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/app/actions";
import { CircleAlert, CircleCheck, X } from "lucide-react";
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
      {pending && <span className="ml-0.5 size-3 animate-spin rounded-full border-[1.5px] border-current border-r-transparent" aria-hidden />}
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
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} role={t.ok ? "status" : "alert"} className="animate-pop pointer-events-auto flex items-start gap-2.5 rounded-lg border border-line bg-surface px-3.5 py-3 text-[13px] text-ink shadow-pop">
          {t.ok ? <CircleCheck className="mt-px size-4 shrink-0 text-good" aria-hidden /> : <CircleAlert className="mt-px size-4 shrink-0 text-bad" aria-hidden />}
          <span className="flex-1">{t.message}</span>
          <button onClick={() => setItems((xs) => xs.filter((x) => x.id !== t.id))} className="-mr-1 grid size-5 place-items-center rounded text-ink-3 hover:bg-surface-2 hover:text-ink" aria-label="Dismiss"><X className="size-3.5" /></button>
        </div>
      ))}
    </div>
  );
}
