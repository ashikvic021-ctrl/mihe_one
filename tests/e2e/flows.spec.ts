import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, user: string) {
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByTestId(`persona-${user}`).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

test("student asks for help and staff can work the case", async ({ page }) => {
  await signIn(page, "u-stu");
  await expect(page.getByRole("heading", { name: /(Good morning|Good afternoon|Good evening), Alex/ })).toBeVisible();
  await page.goto("/me/help");
  await page.getByLabel("What do you need help with?").selectOption("it");
  await page.getByLabel("Subject").fill("E2E: cannot reach Moodle");
  await page.getByLabel("Details").fill("Login loops back to the sign-in page.");
  await page.getByRole("button", { name: "Submit request" }).click();
  await expect(page.getByText(/Case MC-\d+ logged and routed/)).toBeVisible();

  await signIn(page, "u-itf");
  await page.goto("/connect");
  await page.getByRole("link", { name: /E2E: cannot reach Moodle/ }).click();
  await page.getByRole("button", { name: "Resolve" }).click();
  await expect(page.getByText("Case updated.")).toBeVisible();

  await signIn(page, "u-stu");
  await page.goto("/notifications");
  await expect(page.getByText(/Your request is now: resolved/).first()).toBeVisible();
});

test("refunds need a second finance approver (maker-checker)", async ({ page }) => {
  await signIn(page, "u-fin");
  await page.goto("/students/MIHE-260041");
  await page.getByLabel("Amount in AUD").fill("123.45");
  await page.getByLabel("Reason").fill("E2E overpayment");
  await page.getByRole("button", { name: "Submit for approval" }).click();
  await expect(page.getByText(/Another finance approver must decide it/)).toBeVisible();
  await page.goto("/approvals");
  const mine = page.locator("section", { hasText: "Refund A$123.45" });
  await expect(mine.getByText(/another authorised person must decide it/)).toBeVisible();
  await expect(mine.getByRole("button", { name: "Approve" })).toHaveCount(0);

  await signIn(page, "u-fin2");
  await page.goto("/approvals");
  const card = page.locator("section", { hasText: "Refund A$123.45" });
  await card.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText(/Approved\. Any follow-on workflow steps have run/)).toBeVisible();
  await page.goto("/tasks?view=team");
  await expect(page.getByText(/Process approved refund for Alex Smith/)).toBeVisible();
});

test("a failed automation can be retried after the integration recovers", async ({ page }) => {
  await signIn(page, "u-sys");
  await page.goto("/automate");
  await expect(page.getByText(/Moodle LMS is unavailable/)).toBeVisible();
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByText(/Retried: completed/)).toBeVisible();
});

test("confirming an enrolment starts onboarding", async ({ page }) => {
  await signIn(page, "u-adm");
  await page.goto("/admissions");
  await page.getByRole("button", { name: "Confirm enrolment" }).first().click();
  await expect(page.getByText("Enrolment confirmed. Onboarding started automatically.")).toBeVisible();
});

test("roles are enforced on the server", async ({ page }) => {
  await signIn(page, "u-lec");
  for (const path of ["/automate", "/audit", "/governance", "/connect", "/"]) {
    await page.goto(path);
    expect(page.url()).not.toContain(path === "/" ? "/__never" : path + "?");
    await expect(page).toHaveURL(path === "/" ? /\/tasks/ : /\/denied/);
  }
  await page.goto("/students/MIHE-260041");
  await expect(page.getByText("Fee information is restricted for your role.")).toBeVisible();
  await page.getByRole("link", { name: /^Support/ }).click();
  await expect(page.getByText("Restricted. Your role cannot read confidential wellbeing notes.").first()).toBeVisible();
  await page.goto("/students/MIHE-260041?tab=finance");
  await expect(page.getByText("Fee information is restricted for your role.")).toBeVisible();
});

test("command palette searches within permissions", async ({ page }) => {
  await signIn(page, "u-ssa");
  await page.goto("/students");
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox", { name: "Search", exact: true }).fill("Alex Smith");
  await expect(page.getByRole("option", { name: /Student.*Alex Smith/ })).toBeVisible();
  await page.keyboard.press("Escape");
});

test("My MIHE: accept the agreement, confirm details, enrol, and change a class without clashes", async ({ page }) => {
  await signIn(page, "u-stu");
  await expect(page.getByRole("heading", { name: "Needs you" })).toBeVisible();

  // The enrolment page stays locked while mandatory tasks are open.
  await page.goto("/me/enrolment");
  await expect(page.getByText("Clear your mandatory tasks to unlock confirmation.")).toBeVisible();

  await page.goto("/me");
  await page.getByRole("link", { name: "Review and accept" }).first().click();
  await page.getByRole("button", { name: "Accept new version" }).click();
  await expect(page.getByText("Student Agreement accepted")).toBeVisible();
  await page.goto("/me/details?section=contacts");
  await page.getByRole("button", { name: "Confirm these details are correct" }).click();
  await expect(page.getByText("Details confirmed")).toBeVisible();

  await page.goto("/me/enrolment");
  await page.getByRole("button", { name: /Confirm enrolment for Trimester 1, 2027/ }).click();
  await expect(page.getByText("Enrolled for Trimester 1, 2027")).toBeVisible();

  // Class switching keeps the server's clash and seat checks.
  await page.goto("/me/timetable");
  await page.getByLabel("Change ICT202 Tutorial time").selectOption({ label: "Tue 11:00–13:00 · Room 102" });
  await page.getByRole("button", { name: "Switch" }).nth(1).click();
  await expect(page.getByText("That time clashes with your ICT201 tutorial.")).toBeVisible();
  await page.getByLabel("Change ICT201 Tutorial time").selectOption({ label: "Wed 14:00–16:00 · Computer Lab 201" });
  await page.getByRole("button", { name: "Switch" }).first().click();
  await expect(page.getByText("Your ICT201 tutorial is now Wednesday 14:00")).toBeVisible();
});

test("My MIHE: dashboard widgets, search, forms and demo payment save to the record", async ({ page }) => {
  await signIn(page, "u-stu");
  // Search palette opens with the keyboard and jumps to a page.
  await page.keyboard.press("Control+k");
  await page.getByPlaceholder("Search units, tasks, fees, people, actions…").fill("Database Systems");
  await page.getByRole("option", { name: /ICT201 · Database Systems/ }).click();
  await expect(page).toHaveURL(/\/me\/course/);

  // A form becomes a Connect case for the right team.
  await page.goto("/me/forms");
  await page.getByRole("button", { name: "Start" }).nth(1).click();
  await page.getByLabel("Request details").fill("E2E: could I split next trimester's tuition into three instalments?");
  await page.getByRole("button", { name: "Submit request" }).click();
  await expect(page.getByText(/Request MC-\d+ is with Finance/)).toBeVisible();

  // Demo checkout pays the library fine and clears the hold. No money moves.
  await page.goto("/me/fees");
  await page.getByRole("button", { name: "Pay now" }).click();
  await page.getByRole("dialog").getByLabel(/Library fine/).check();
  await page.getByRole("dialog").getByRole("button", { name: /^Pay / }).click();
  await expect(page.getByText("Demo payment recorded")).toBeVisible();

  // Wellbeing check-ins stay private and are saved.
  await page.goto("/me");
  await page.getByRole("button", { name: "Good", exact: true }).click();
  await expect(page.getByText("Check-in saved privately")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Saved privately. Last check-in: good.")).toBeVisible();
});

test("staff arriving from the MIHE website can go back to it", async ({ page }) => {
  await page.context().clearCookies();
  await page.goto("/login?from=website");
  const back = page.getByTestId("back-to-website");
  await expect(back).toHaveText("Back to the MIHE website");
  await expect(back).toHaveAttribute("href", /\/contact#staff-access$/);
  await expect(page.getByRole("heading", { name: "Sign in to MIHE ONE" })).toBeVisible();
});
