"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import * as A from "@/app/my-actions";
import type { MyResult } from "@/app/my-actions";
import { useStored } from "@/components/use-stored";
import type { PortalSettings } from "@/lib/my/settings";
import type { PortalData, WidgetLayoutItem } from "@/lib/my/types";

export type ProfilePatch = { preferred_name?: string; address?: string; mobile?: string; emergency_name?: string; emergency_phone?: string };
type Patch = (d: PortalData) => PortalData;

export type PortalActions = {
  refresh: () => void;
  toggleTask: (id: string) => void;
  addTask: (title: string) => void;
  updateStudent: (patch: ProfilePatch) => void;
  acceptAgreement: () => void;
  confirmDetails: () => void;
  withdrawUnit: (code: string) => void;
  swapUnit: (from: string, to: string) => void;
  moveUnit: (code: string, periodId: string) => void;
  confirmEnrolment: () => void;
  switchClass: (activityId: string) => void;
  rsvpEvent: (id: string) => void;
  joinCommunity: (id: string) => void;
  leaveCommunity: (id: string) => void;
  postToCommunity: (id: string, body: string) => void;
  reactToPost: (id: string) => void;
  readCommunity: (id: string) => void;
  markAnnouncementRead: (id: string) => void;
  markAllAnnouncementsRead: () => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  checkInWellbeing: (mood: number) => void;
  bookCounselling: () => void;
  bookStudySpace: (id: string) => void;
  payFees: (ids: string[]) => void;
  setWidgetLayout: (layout: WidgetLayoutItem[]) => void;
  starQuickLink: (key: string) => void;
  submitForm: (name: string, details: string) => void;
  replyToForm: (id: string, text: string) => void;
  requestTranscript: () => void;
  saveSettings: (settings: PortalSettings, message?: string) => void;
  sendMessage: (conversationId: string, text: string) => void;
  readConversation: (conversationId: string) => void;
  askHandOff: (question: string) => void;
};

type Ctx = { data: PortalData; actions: PortalActions; pending: boolean };
const PortalContext = createContext<Ctx | null>(null);

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error("usePortal must be used inside PortalProvider");
  return ctx;
}

/**
 * Holds the student's portal data, loaded on the server from the database. Each action applies an
 * optimistic change, calls a server action, and the server's fresh data replaces the guess when it
 * arrives. If the server refuses, the optimistic change falls away and the reason is shown.
 */
export function PortalProvider({ initial, children }: { initial: PortalData; children: React.ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [data, apply] = useOptimistic(initial, (state: PortalData, patch: Patch) => patch(state));

  const run = useCallback((patch: Patch | null, call: () => Promise<MyResult>, quiet = false) => {
    startTransition(async () => {
      if (patch) apply(patch);
      const r = await call();
      if (!r.ok) toast.error(r.message);
      else if (!quiet) toast.success(r.message, r.detail ? { description: r.detail } : undefined);
    });
  }, [apply]);

  const actions = useMemo<PortalActions>(() => {
    const now = () => new Date().toISOString();
    return {
      refresh: () => startTransition(() => router.refresh()),
      toggleTask: (id) => {
        const task = initial.tasks.find((t) => t.id === id);
        if (!task) return;
        if (task.action_kind) {
          toast.message(task.title, { description: `Use “${task.cta_label || "the action button"}” to complete this task.` });
          if (task.cta_path) router.push(task.cta_path);
          return;
        }
        const done = task.status !== "completed";
        run((d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === id ? { ...t, status: done ? "completed" : "current" } : t)) }), () => A.myToggleTask(id, done));
      },
      addTask: (title) => run((d) => ({
        ...d, tasks: [{ id: `tmp-${title}`, title, detail: "", category: "Personal", source: "Personal", mandatory: false, important: false, due: "", status: "current", pathway: null, step: null, cta_label: null, cta_path: null, action_kind: null, personal: true }, ...d.tasks],
      }), () => A.myAddTask(title)),
      updateStudent: (patch) => run((d) => ({ ...d, student: { ...d.student, ...patch } }), () => A.myUpdateProfile(patch)),
      acceptAgreement: () => run((d) => ({ ...d, student: { ...d.student, agreement_accepted: true }, tasks: d.tasks.map((t) => (t.action_kind === "accept_agreement" ? { ...t, status: "completed" } : t)) }), () => A.myAcceptAgreement()),
      confirmDetails: () => run((d) => ({ ...d, tasks: d.tasks.map((t) => (t.action_kind === "confirm_details" ? { ...t, status: "completed" } : t)) }), () => A.myConfirmDetails()),
      withdrawUnit: (code) => run((d) => ({ ...d, units: d.units.map((u) => (u.code === code && u.status === "enrolled" ? { ...u, status: "withdrawn" } : u)), classes: d.classes.filter((c) => c.unit_code !== code) }), () => A.myWithdrawUnit(code)),
      swapUnit: (from, to) => run(null, () => A.mySwapUnit(from, to)),
      moveUnit: (code, periodId) => run((d) => ({ ...d, units: d.units.map((u) => (u.code === code && u.status === "planned" ? { ...u, period_id: periodId } : u)) }), () => A.myMoveUnit(code, periodId)),
      confirmEnrolment: () => run(null, () => A.myConfirmEnrolment()),
      switchClass: (activityId) => run(null, () => A.mySwitchClass(activityId)),
      rsvpEvent: (id) => run((d) => ({ ...d, events: d.events.map((e) => (e.id === id ? { ...e, rsvp: !e.rsvp, waitlisted: !e.rsvp && e.going >= e.capacity, going: e.rsvp ? (e.waitlisted ? e.going : e.going - 1) : e.going >= e.capacity ? e.going : e.going + 1 } : e)) }), () => A.myRsvp(id)),
      joinCommunity: (id) => run((d) => ({ ...d, communities: d.communities.map((c) => (c.id === id ? { ...c, joined: true, members: c.members + 1 } : c)) }), () => A.myJoinCommunity(id)),
      leaveCommunity: (id) => run((d) => ({ ...d, communities: d.communities.map((c) => (c.id === id ? { ...c, joined: false, unread: 0, members: c.members - 1 } : c)) }), () => A.myLeaveCommunity(id)),
      postToCommunity: (id, body) => run((d) => {
        const name = d.communities.find((c) => c.id === id)?.name ?? "";
        return { ...d, communityPosts: [{ id: `tmp-${now()}`, community: name, author: "You", body, date: now(), reactions: 0, comments: 0 }, ...d.communityPosts] };
      }, () => A.myPost(id, body)),
      reactToPost: (id) => run((d) => ({ ...d, communityPosts: d.communityPosts.map((p) => (p.id === id ? { ...p, reacted: !p.reacted, reactions: p.reactions + (p.reacted ? -1 : 1) } : p)) }), () => A.myReact(id), true),
      readCommunity: (id) => run((d) => ({ ...d, communities: d.communities.map((c) => (c.id === id ? { ...c, unread: 0 } : c)) }), () => A.myReadCommunity(id), true),
      markAnnouncementRead: (id) => run((d) => ({ ...d, announcements: d.announcements.map((a) => (a.id === id ? { ...a, read: true } : a)) }), () => A.myReadAnnouncements(id), true),
      markAllAnnouncementsRead: () => run((d) => ({ ...d, announcements: d.announcements.map((a) => ({ ...a, read: true })) }), () => A.myReadAnnouncements()),
      markNotificationRead: (id) => run((d) => ({ ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }), () => A.myReadNotifications(id), true),
      markAllNotificationsRead: () => run((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) }), () => A.myReadNotifications()),
      checkInWellbeing: (mood) => run((d) => ({ ...d, wellbeing: [{ id: `tmp-${now()}`, mood, date: now() }, ...d.wellbeing] }), () => A.myCheckIn(mood)),
      bookCounselling: () => run(null, () => A.myBookCounselling()),
      bookStudySpace: (id) => run((d) => ({ ...d, studySpaces: d.studySpaces.map((s) => (s.id === id && s.bookable ? { ...s, booked: s.booked ? null : "the next hour", occupied: s.occupied + (s.booked ? -1 : 1) } : s)) }), () => A.myToggleSpace(id)),
      payFees: (ids) => run((d) => ({ ...d, fees: d.fees.map((f) => (ids.includes(f.id) ? { ...f, paid: f.amount, status: "paid" } : f)) }), () => A.myDemoPay(ids)),
      setWidgetLayout: (layout) => run((d) => ({ ...d, widgetLayout: layout }), () => A.mySaveLayout(layout), true),
      starQuickLink: (key) => run((d) => {
        const s = d.student.starred_links;
        return { ...d, student: { ...d.student, starred_links: s.includes(key) ? s.filter((k) => k !== key) : [...s, key] } };
      }, () => A.myToggleStar(key)),
      submitForm: (name, details) => run(null, () => A.mySubmitForm(name, details)),
      replyToForm: (id, text) => run(null, () => A.myReplyToForm(id, text)),
      requestTranscript: () => run(null, () => A.myRequestTranscript()),
      saveSettings: (settings, message) => run((d) => ({ ...d, settings }), () => A.mySaveSettings(settings, message)),
      sendMessage: (conversationId, text) => run((d) => ({
        ...d, conversations: d.conversations.map((c) => (c.id === conversationId ? { ...c, unread: 0, last_message: text, messages: [...c.messages, { from: "me", text, at: now() }] } : c)),
      }), () => A.mySendMessage(conversationId, text), true),
      readConversation: (conversationId) => run((d) => ({ ...d, conversations: d.conversations.map((c) => (c.id === conversationId ? { ...c, unread: 0 } : c)) }), () => A.myReadConversation(conversationId), true),
      askHandOff: (question) => run(null, () => A.myAskHandOff(question)),
    };
  }, [initial.tasks, router, run]);

  const value = useMemo(() => ({ data, actions, pending }), [data, actions, pending]);
  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

// ───────────────────────── UI state: panels and Ask MIHE ─────────────────────────

export type PanelName = "search" | "notifications" | "messages" | "id" | "ask" | null;
type UiCtx = { panel: PanelName; open: (name: Exclude<PanelName, null>) => void; close: () => void; askSeed: { id: number; q: string }; ask: (q?: string) => void };
const UiContext = createContext<UiCtx | null>(null);

export function UiProvider({ children }: { children: React.ReactNode }) {
  const [panel, setPanel] = useState<PanelName>(null);
  const [askSeed, setAskSeed] = useState({ id: 0, q: "" });
  const value = useMemo<UiCtx>(() => ({
    panel,
    open: (name) => setPanel(name),
    close: () => setPanel(null),
    askSeed,
    ask: (q) => { if (q) setAskSeed((s) => ({ id: s.id + 1, q })); setPanel("ask"); },
  }), [panel, askSeed]);
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error("useUi must be used inside UiProvider");
  return ctx;
}

/** Light, dark or system theme, shared with the staff shell through the same stored preference. */
export function useThemePref() {
  const [theme, setTheme] = useStored("mihe-theme", "light");
  useEffect(() => {
    const apply = () => document.documentElement.classList.toggle("dark", theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches));
    apply();
    if (theme !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);
  return [theme, setTheme] as const;
}
