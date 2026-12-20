"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertPermission } from "@/lib/auth/session";
import * as portal from "@/lib/services/portal";
import * as my from "@/lib/services/my-portal";
import { CHANNELS, EVENT_TYPES } from "@/lib/my/settings";
import { WIDGETS } from "@/lib/my/nav";

/**
 * Server actions behind the combined My MIHE portal. Each one checks self.portal, validates its
 * input and calls a service that works only on the signed-in student's own record.
 */
export type MyResult = { ok: boolean; message: string; detail?: string };

async function act(fn: (u: Awaited<ReturnType<typeof assertPermission>>) => Promise<string | { message: string; detail?: string }>): Promise<MyResult> {
  try {
    const u = await assertPermission("self.portal");
    const r = await fn(u);
    revalidatePath("/me", "layout");
    return typeof r === "string" ? { ok: true, message: r } : { ok: true, ...r };
  } catch (err) {
    if (err instanceof z.ZodError) return { ok: false, message: err.issues.map((i) => i.message).join(" ") };
    return { ok: false, message: err instanceof Error ? err.message : "Something went wrong." };
  }
}

const id = z.string().trim().min(1).max(80);
const text = (max: number) => z.string().trim().min(1, "Please write something first.").max(max, `Keep it under ${max} characters.`);
const DAY_NAMES: Record<number, string> = { 1: "Monday", 2: "Tuesday", 3: "Wednesday", 4: "Thursday", 5: "Friday" };

// ── Tasks ──
export async function myToggleTask(taskId: string, done: boolean) {
  return act(async (u) => {
    const title = await portal.setTaskDone(u, id.parse(taskId), z.boolean().parse(done));
    return done ? `Completed: ${title}` : `Moved back to current: ${title}`;
  });
}
export async function myAddTask(title: string) {
  return act(async (u) => { await portal.addPersonalTask(u, text(160).parse(title), null); return "Task added to your list"; });
}

// ── Profile and preferences ──
const profilePatch = z.object({
  preferred_name: z.string().trim().max(60).optional(), address: z.string().trim().max(200).optional(), mobile: z.string().trim().max(30).optional(),
  emergency_name: z.string().trim().max(80).optional(), emergency_phone: z.string().trim().max(30).optional(),
});
export async function myUpdateProfile(patch: my.ProfilePatch) {
  return act(async (u) => {
    const r = await my.updateProfile(u, profilePatch.parse(patch));
    return { message: "Details saved", detail: r.confirmedTask ? "Your census details check is complete." : undefined };
  });
}
const layoutSchema = z.array(z.object({ widget: z.enum(WIDGETS.map((w) => w.id) as [string, ...string[]]), order: z.number().int(), size: z.enum(["sm", "md", "lg"]), hidden: z.boolean() })).max(WIDGETS.length);
export async function mySaveLayout(layout: unknown) {
  return act(async (u) => { await my.savePreferences(u, { widget_layout: layoutSchema.parse(layout) }); return "Dashboard saved"; });
}
export async function myToggleStar(key: string) {
  return act(async (u) => ((await my.toggleStar(u, id.parse(key))) ? "Pinned to your sidebar" : "Removed from your sidebar"));
}
const settingsSchema = z.object({
  privacy: z.object({ profile: z.string().max(60), messages: z.string().max(60) }),
  notifications: z.record(z.enum(EVENT_TYPES as [string, ...string[]]), z.record(z.enum(CHANNELS as [string, ...string[]]), z.boolean())),
  digest: z.boolean(), quiet: z.boolean(),
});
export async function mySaveSettings(settings: unknown, message?: string) {
  return act(async (u) => { await my.savePreferences(u, { settings: settingsSchema.parse(settings) }); return message ? z.string().max(120).parse(message) : "Settings saved"; });
}

// ── Study ──
export async function myAcceptAgreement() {
  return act(async (u) => ((await my.acceptAgreement(u)) ? { message: "Student Agreement accepted", detail: "Enrolment for next trimester is no longer blocked by this task." } : "You have already accepted the current agreement"));
}
export async function myConfirmDetails() {
  return act(async (u) => ((await my.confirmDetails(u)) ? { message: "Details confirmed", detail: "Registry will use these details at census." } : "Your details are already confirmed"));
}
export async function myWithdrawUnit(code: string) {
  return act(async (u) => {
    const c = id.parse(code);
    const timing = await portal.withdrawUnit(u, c);
    return {
      message: `${c} withdrawn`,
      detail: timing === "before_census" ? "Before census, so this unit is not charged. Registry will confirm." : "No fail grade is recorded and fees for this unit still apply. Registry will confirm.",
    };
  });
}
export async function mySwapUnit(fromCode: string, toCode: string) {
  return act(async (u) => { await my.swapUnit(u, id.parse(fromCode), id.parse(toCode)); return { message: `Swapped to ${toCode}`, detail: `${fromCode} is back in your plan.` }; });
}
export async function myMoveUnit(code: string, periodId: string) {
  return act(async (u) => `${code} moved to ${await my.movePlannedUnit(u, id.parse(code), id.parse(periodId))}`);
}
export async function myConfirmEnrolment() {
  return act(async (u) => { const r = await portal.enrolNextPeriod(u); return { message: `Enrolled for ${r.period}`, detail: r.units.join(", ") }; });
}
export async function mySwitchClass(activityId: string) {
  return act(async (u) => {
    const a = await portal.switchActivity(u, id.parse(activityId));
    return `Your ${a.unit_code} ${a.kind} is now ${DAY_NAMES[a.weekday]} ${a.starts}`;
  });
}

// ── Engagement ──
export async function myRsvp(eventId: string) {
  return act(async (u) => {
    const r = await portal.toggleRsvp(u, id.parse(eventId));
    if (r.waitlisted) return { message: "Added to the waitlist", detail: `${r.title} is full. You'll get the next free place.` };
    return { message: r.going ? "You're going" : "RSVP removed", detail: r.title };
  });
}
export async function myReadAnnouncements(announcementId?: string) {
  return act(async (u) => { await portal.markAnnouncementsRead(u, announcementId ? id.parse(announcementId) : undefined); return announcementId ? "Marked as read" : "All announcements marked as read"; });
}
export async function myReadNotifications(notificationId?: string) {
  return act(async (u) => { await my.markNotificationsRead(u, notificationId ? z.string().uuid().parse(notificationId) : undefined); return notificationId ? "Marked as read" : "Notifications cleared"; });
}
export async function myCheckIn(mood: number) {
  return act(async (u) => {
    const r = await portal.checkIn(u, z.number().int().min(1).max(5).parse(mood));
    return { message: "Check-in saved privately", detail: r.suggestSupport ? "Two low check-ins in a row. Free, confidential counselling is on the Wellbeing page." : undefined };
  });
}
export async function myBookCounselling() {
  return act(async (u) => ({ message: "Counselling request sent", detail: `Request ${await my.bookCounselling(u)}. Student Success will contact you to arrange a time.` }));
}
export async function myToggleSpace(spaceId: string) {
  return act(async (u) => {
    const r = await my.toggleSpaceBooking(u, id.parse(spaceId));
    return r.booked ? { message: "Study space booked", detail: `${r.name}, held for the next hour.` } : { message: "Booking cancelled", detail: r.name };
  });
}
export async function myJoinCommunity(communityId: string) {
  return act(async (u) => `Joined ${await my.joinCommunity(u, id.parse(communityId))}`);
}
export async function myLeaveCommunity(communityId: string) {
  return act(async (u) => `Left ${await my.leaveCommunity(u, id.parse(communityId))}`);
}
export async function myPost(communityId: string, body: string) {
  return act(async (u) => { await my.postToCommunity(u, id.parse(communityId), text(1000).parse(body)); return "Posted"; });
}
export async function myReact(postId: string) {
  return act(async (u) => ((await my.toggleReaction(u, id.parse(postId))) ? "Reaction added" : "Reaction removed"));
}
export async function myReadCommunity(communityId: string) {
  return act(async (u) => { await my.markCommunityRead(u, id.parse(communityId)); return "Up to date"; });
}

// ── Fees (demo checkout: no payment provider, no money moves) ──
export async function myDemoPay(invoiceIds: string[]) {
  return act(async (u) => {
    const r = await my.recordDemoPayment(u, z.array(id).min(1).max(20).parse(invoiceIds));
    return { message: "Demo payment recorded", detail: `Receipt ${r.number} for A$${(r.total / 100).toFixed(2)}. No money moved.${r.holdsCleared ? " Your library hold is cleared." : ""}` };
  });
}

// ── Requests ──
export async function mySubmitForm(name: string, details: string) {
  return act(async (u) => {
    const r = await my.submitForm(u, text(120).parse(name), text(4000).parse(details));
    return { message: `${name} submitted`, detail: `Request ${r.number} is with ${r.team}.` };
  });
}
export async function myReplyToForm(caseId: string, reply: string) {
  return act(async (u) => { await my.replyToForm(u, z.string().uuid().parse(caseId), text(4000).parse(reply)); return { message: "Reply sent", detail: "The team has your update." }; });
}
export async function myRequestTranscript() {
  return act(async (u) => { await my.requestTranscript(u); return { message: "Transcript issued", detail: "Your unofficial transcript is in Documents. Ask Registry for an official copy." }; });
}
export async function myAskHandOff(question: string) {
  return act(async (u) => ({ message: "Sent to a person", detail: `Request ${await my.askHandOff(u, text(1000).parse(question))}. Student Success will reply in Forms and requests.` }));
}

// ── Messages ──
export async function mySendMessage(conversationId: string, body: string) {
  return act(async (u) => { await my.sendMessage(u, id.parse(conversationId), text(2000).parse(body)); return "Message sent"; });
}
export async function myReadConversation(conversationId: string) {
  return act(async (u) => { await my.markConversationRead(u, id.parse(conversationId)); return "Read"; });
}
