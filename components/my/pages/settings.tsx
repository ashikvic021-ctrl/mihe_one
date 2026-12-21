"use client";
import { Bell, Moon, Palette, ShieldCheck, Sun } from "lucide-react";
import { usePortal, useThemePref } from "@/components/my/portal-context";
import { PageHeader } from "@/components/my/kit";
import { Switch } from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import { CHANNELS, EVENT_TYPES, PRIVACY, type PortalSettings } from "@/lib/my/settings";

export default function SettingsPage() {
  const { data, actions } = usePortal();
  const [theme, setTheme] = useThemePref();
  const s = data.settings;
  const save = (patch: Partial<PortalSettings>, message?: string) => actions.saveSettings({ ...s, ...patch }, message);
  const toggle = (type: string, channel: string) => save({ notifications: { ...s.notifications, [type]: { ...s.notifications[type], [channel]: !s.notifications[type]?.[channel] } } });
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Account" title="Account settings" description="Choose who can see your profile, what we notify you about, and how My MIHE looks." />
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
        <h2 className="mb-1 flex items-center gap-2 font-heading text-[16px] font-semibold text-foreground"><ShieldCheck aria-hidden="true" className="h-4 w-4 text-brand" /> Privacy</h2>
        <p className="mb-4 text-[13px] text-muted-foreground">Your record is always visible to MIHE staff who need it to support you.</p>
        {([{ key: "profile", label: "Who can see my profile", options: PRIVACY.profile }, { key: "messages", label: "Who can message me", options: PRIVACY.messages }] as const).map((group) => (
          <fieldset key={group.key} className="mb-4 last:mb-0">
            <legend className="mb-2 text-[13px] font-medium text-foreground">{group.label}</legend>
            <div className="flex flex-wrap gap-2">
              {group.options.map((option) => (
                <button key={option} type="button" aria-pressed={s.privacy[group.key] === option} onClick={() => save({ privacy: { ...s.privacy, [group.key]: option } }, "Privacy preference saved")}
                  className={cn("rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors", s.privacy[group.key] === option ? "border-brand bg-brand text-white" : "border-border bg-card text-muted-foreground hover:text-foreground")}>{option}</button>
              ))}
            </div>
          </fieldset>
        ))}
      </section>
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
        <h2 className="mb-1 flex items-center gap-2 font-heading text-[16px] font-semibold text-foreground"><Bell aria-hidden="true" className="h-4 w-4 text-brand" /> Notifications</h2>
        <p className="mb-4 text-[13px] text-muted-foreground">Choose a channel for each kind of update. Email and push are simulated in this demo; nothing is sent.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-border text-[11.5px] uppercase tracking-wide text-muted-foreground">
                <th className="py-2 font-semibold">Update</th>
                {CHANNELS.map((c) => <th key={c} className="py-2 text-center font-semibold">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {EVENT_TYPES.map((type) => (
                <tr key={type} className="border-b border-border last:border-0">
                  <td className="py-2.5 text-foreground">{type}</td>
                  {CHANNELS.map((c) => (
                    <td key={c} className="py-2.5 text-center"><Switch checked={!!s.notifications[type]?.[c]} onCheckedChange={() => toggle(type, c)} aria-label={`${c} notifications for ${type}`} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 space-y-3 border-t border-border pt-4">
          <label className="flex items-center justify-between gap-4 text-[13.5px] text-foreground">Daily digest instead of individual emails<Switch checked={s.digest} onCheckedChange={(v) => save({ digest: v })} aria-label="Daily digest" /></label>
          <label className="flex items-center justify-between gap-4 text-[13.5px] text-foreground">Quiet hours from 9pm to 7am<Switch checked={s.quiet} onCheckedChange={(v) => save({ quiet: v })} aria-label="Quiet hours" /></label>
        </div>
      </section>
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
        <h2 className="mb-1 flex items-center gap-2 font-heading text-[16px] font-semibold text-foreground"><Palette aria-hidden="true" className="h-4 w-4 text-brand" /> Appearance</h2>
        <p className="mb-3 text-[13px] text-muted-foreground">Both themes meet WCAG 2.2 AA contrast for body text.</p>
        <div className="flex flex-wrap gap-2">
          {[{ key: "light", label: "Light", icon: Sun }, { key: "dark", label: "Dark", icon: Moon }, { key: "system", label: "Auto", icon: Palette }].map((option) => {
            const Icon = option.icon;
            return (
              <button key={option.key} type="button" onClick={() => setTheme(option.key)} aria-pressed={theme === option.key}
                className={cn("inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors", theme === option.key ? "border-brand bg-brand text-white" : "border-border bg-card text-muted-foreground hover:text-foreground")}>
                <Icon aria-hidden="true" className="h-4 w-4" /> {option.label}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
