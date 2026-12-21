"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { assertPermission, demoSignInEnabled, endSession, getUser, startSession, has, type SessionUser } from "@/lib/auth/session";
import { one, tx } from "@/lib/db";
import { audit } from "@/lib/workflow/engine";
import * as work from "@/lib/services/work";
import * as connect from "@/lib/services/connect";
import * as records from "@/lib/services/records";
import * as automate from "@/lib/services/automate";
import * as portal from "@/lib/services/portal";
import { search as runSearch, type SearchHit } from "@/lib/services/search";
import type { Permission } from "@/lib/auth/permissions";

export type ActionState = { ok: boolean; message: string } | null;

async function run(fn: () => Promise<string>, paths: string[] = ["/"]): Promise<ActionState> {
  try {
    const message = await fn();
    for (const p of paths) revalidatePath(p, "layout");
    return { ok: true, message };
  } catch (err) {
    if (err instanceof z.ZodError) return { ok: false, message: err.issues.map((i) => i.message).join(" ") };
    return { ok: false, message: err instanceof Error ? err.message : "Something went wrong." };
  }
}

async function staff(permission?: Permission): Promise<SessionUser> {
  if (permission) return assertPermission(permission);
  const u = await getUser();
  if (!u) throw new Error("Your session has ended. Sign in again.");
  if (u.role === "student") throw new Error("Staff only.");
  return u;
}

const str = (max = 2000) => z.string().trim().min(1, "Please fill in every required field.").max(max);

// ───────────── Session ─────────────
export async function signIn(formData: FormData) {
  if (!demoSignInEnabled()) throw new Error("Demo sign-in is disabled. Use institutional single sign-on.");
  const id = z.string().parse(formData.get("userId"));
  const u = await one<{ id: string; full_name: string; role: string }>(`select id, full_name, role from users where id = $1 and is_active`, [id]);
  if (!u) throw new Error("Unknown user");
  await startSession(u.id);
  await tx((t) => audit(t, { actorId: u.id, actorLabel: u.full_name, action: "session.signed_in", detail: { method: "demo" } }));
  redirect(u.role === "student" ? "/me" : "/");
}

export async function signOut() {
  const u = await getUser();
  if (u) await tx((t) => audit(t, { actorId: u.id, actorLabel: u.full_name, action: "session.signed_out" }));
  await endSession();
  redirect("/login");
}

// ───────────── Search ─────────────
export async function searchAction(q: string): Promise<SearchHit[]> {
  const u = await getUser();
  if (!u) return [];
  return runSearch(u, q);
}

// ───────────── Tasks ─────────────
export async function setTaskStatusAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await staff();
    const status = z.enum(["open", "in_progress", "done"]).parse(fd.get("status"));
    await work.setTaskStatus(u, z.string().uuid().parse(fd.get("id")), status);
    return status === "done" ? "Task completed." : "Task updated.";
  });
}

export async function createTaskAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await staff();
    const due = fd.get("due_at") ? new Date(String(fd.get("due_at"))).toISOString() : null;
    await work.createTask(u, {
      title: str(200).parse(fd.get("title")),
      team: (fd.get("team") as string) || null,
      assignee_id: (fd.get("assignee_id") as string) || u.id,
      priority: z.enum(["low", "normal", "high", "urgent"]).parse(fd.get("priority") ?? "normal"),
      due_at: due,
    });
    return "Task created.";
  });
}

// ───────────── Approvals ─────────────
export async function decideApprovalAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await staff();
    const decision = z.enum(["approved", "rejected"]).parse(fd.get("decision"));
    const note = (fd.get("note") as string | null)?.trim() || null;
    if (decision === "rejected" && !note) throw new Error("Give a reason when rejecting.");
    await work.decideApproval(u, z.string().uuid().parse(fd.get("id")), decision, note);
    return decision === "approved" ? "Approved. Any follow-on workflow steps have run." : "Rejected. The requester has been notified.";
  });
}

// ───────────── Notifications ─────────────
export async function markAllReadAction() {
  const u = await getUser();
  if (u) await work.markNotificationsRead(u);
  revalidatePath("/", "layout");
}

// ───────────── MIHE Connect ─────────────
export async function createCaseAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await getUser();
    if (!u) throw new Error("Your session has ended.");
    if (u.role !== "student" && !has(u, "connect.manage")) throw new Error("You can view but not log cases.");
    const c = await connect.createCase(u, {
      student_id: (fd.get("student_id") as string)?.trim() || null,
      category_id: str(50).parse(fd.get("category_id")),
      subject: str(160).parse(fd.get("subject")),
      description: str(4000).parse(fd.get("description")),
      priority: u.role === "student" ? "normal" : z.enum(["low", "normal", "high", "urgent"]).parse(fd.get("priority") ?? "normal"),
    });
    return `Case ${c.number} logged and routed.`;
  });
}

export async function addCaseNoteAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await getUser();
    if (!u) throw new Error("Your session has ended.");
    await connect.addCaseNote(u, z.string().uuid().parse(fd.get("id")), str(4000).parse(fd.get("body")), fd.get("internal") === "on");
    return "Note added.";
  });
}

export async function setCaseStatusAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await staff("connect.manage");
    await connect.setCaseStatus(u, z.string().uuid().parse(fd.get("id")), z.enum(["in_progress", "awaiting_student", "resolved"]).parse(fd.get("status")));
    return "Case updated.";
  });
}

// ───────────── Students / finance / admissions ─────────────
export async function raiseAlertAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await staff("academic.raise_alert");
    await records.raiseAcademicAlert(u, str(20).parse(fd.get("student_id")), str(1000).parse(fd.get("concern")));
    return "Alert raised. The student's adviser has a follow-up task. Nothing changes on the student's record or enrolment.";
  });
}

export async function requestRefundAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await staff("finance.request_refund");
    const dollars = z.coerce.number().positive("Enter a refund amount above zero.").max(100000).parse(fd.get("amount"));
    await records.requestRefund(u, str(20).parse(fd.get("student_id")), Math.round(dollars * 100), str(500).parse(fd.get("reason")));
    return "Refund request raised. Another finance approver must decide it.";
  });
}

export async function confirmEnrolmentAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await staff("admissions.manage");
    const r = await records.confirmEnrolment(u, str(20).parse(fd.get("id")));
    const failed = r.executions.filter((e) => e.status === "failed").length;
    return failed ? "Enrolment confirmed, but onboarding hit an integration failure. It is waiting in MIHE Automate for retry." : "Enrolment confirmed. Onboarding started automatically.";
  });
}

// ───────────── Campus ─────────────
export async function reportFaultAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await assertPermission("campus.report_fault");
    await records.reportFault(u, str(40).parse(fd.get("asset_id")), str(1000).parse(fd.get("description")));
    return "Thanks. A work order has been created for IT & Facilities.";
  });
}

export async function markRepairedAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await staff("campus.view");
    if (!["it_facilities", "operations_manager"].includes(u.role)) throw new Error("Only IT & Facilities or Operations can verify repairs.");
    await records.markAssetRepaired(u, str(40).parse(fd.get("asset_id")));
    return "Repair verified and work order closed.";
  });
}

// ───────────── Governance ─────────────
export async function updateObligationAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await staff("governance.manage");
    await records.setObligationStatus(u, str(20).parse(fd.get("id")), z.enum(["open", "in_progress", "evidence_submitted", "complete"]).parse(fd.get("status")), fd.get("evidence") === "on");
    return "Obligation updated.";
  });
}

export async function runDeadlineScanAction() {
  return run(async () => {
    const u = await staff();
    if (!has(u, "governance.manage") && !has(u, "automate.manage")) throw new Error("Only Compliance or a system administrator can run the scan.");
    const r = await records.runDeadlineScan({ id: u.id, label: u.full_name });
    return r.created ? `${r.created} reminder task${r.created === 1 ? "" : "s"} created for ${r.due} obligation${r.due === 1 ? "" : "s"} due within 30 days.` : `Already run today: ${r.due} obligations due within 30 days, no duplicate tasks created.`;
  });
}

// ───────────── MIHE Automate ─────────────
export async function toggleWorkflowAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await staff("automate.manage");
    const enabled = fd.get("enabled") === "true";
    await automate.setWorkflowEnabled(u, str(80).parse(fd.get("id")), enabled);
    return enabled ? "Workflow resumed." : "Workflow paused. New events will be recorded as skipped until it is resumed.";
  });
}

export async function toggleIntegrationAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await staff("automate.manage");
    const healthy = fd.get("healthy") === "true";
    await automate.setIntegrationHealth(u, str(40).parse(fd.get("id")), healthy);
    return healthy ? "Integration marked healthy." : "Integration marked down (simulated outage).";
  });
}

export async function retryExecutionAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await staff("automate.manage");
    const status = await automate.retryExecution(u, z.string().uuid().parse(fd.get("id")));
    return status === "failed" ? "Retried, but it failed again. Check the integration." : `Retried: ${status.replace("_", " ")}.`;
  });
}

// ───────────── MIHE Intelligence ─────────────
export async function askAction(question: string) {
  const u = await getUser();
  if (!u) throw new Error("Your session has ended.");
  const { ask } = await import("@/lib/services/intelligence");
  const answer = await ask(u, question.slice(0, 500));
  await tx((t) => audit(t, { actorId: u.id, actorLabel: u.full_name, action: "intelligence.asked", detail: { question: question.slice(0, 200), answered: answer.source !== null } }));
  return answer;
}

// ───────────── My MIHE (student portal) ─────────────
// Every action checks self.portal; the services take the student id from the session only.
const ME = ["/me"];

export async function withdrawUnitAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await assertPermission("self.portal");
    const code = str(20).parse(fd.get("unit_code"));
    const timing = await portal.withdrawUnit(u, code);
    return timing === "before_census"
      ? `Withdrawn from ${code}. It was before census, so this unit will not be charged.`
      : `Withdrawn from ${code}. No fail grade is recorded; fees for this unit still apply.`;
  }, ME);
}

export async function enrolNextAction() {
  return run(async () => {
    const u = await assertPermission("self.portal");
    const r = await portal.enrolNextPeriod(u);
    return `Enrolled in ${r.units.join(", ")} for ${r.period}.`;
  }, ME);
}

export async function switchClassAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await assertPermission("self.portal");
    const a = await portal.switchActivity(u, str(40).parse(fd.get("activity_id")));
    return `Your ${a.unit_code} ${a.kind} is now ${["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"][a.weekday]} ${a.starts}.`;
  }, ME);
}

export async function studentTaskAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await assertPermission("self.portal");
    const id = str(60).parse(fd.get("task_id"));
    const op = z.enum(["done", "undo", "respond"]).parse(fd.get("op"));
    if (op === "respond") return `Done: ${await portal.respondToTask(u, id)}.`;
    const title = await portal.setTaskDone(u, id, op === "done");
    return op === "done" ? `Completed: ${title}.` : `Moved back to current: ${title}.`;
  }, ME);
}

export async function addStudentTaskAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await assertPermission("self.portal");
    const due = (fd.get("due") as string | null)?.trim() || null;
    await portal.addPersonalTask(u, str(160).parse(fd.get("title")), due ? z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date.").parse(due) : null);
    return "Task added.";
  }, ME);
}

export async function readAnnouncementsAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await assertPermission("self.portal");
    const id = (fd.get("id") as string | null) || undefined;
    await portal.markAnnouncementsRead(u, id);
    return id ? "Marked as read." : "All announcements marked as read.";
  }, ME);
}

export async function rsvpAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await assertPermission("self.portal");
    const r = await portal.toggleRsvp(u, str(40).parse(fd.get("event_id")));
    return r.waitlisted ? `${r.title} is full, so you are on the waitlist.` : r.going ? `You're going to ${r.title}.` : `RSVP cancelled for ${r.title}.`;
  }, ME);
}

export async function wellbeingAction(_: ActionState, fd: FormData) {
  return run(async () => {
    const u = await assertPermission("self.portal");
    const r = await portal.checkIn(u, z.coerce.number().int().min(1).max(5).parse(fd.get("mood")));
    return r.suggestSupport
      ? "Thanks for checking in. It sounds like a hard stretch: Student Services can help, and it's free and confidential."
      : "Thanks for checking in. Only you can see this.";
  }, ME);
}
