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

test("student portal: accept the agreement, enrol, and change a class without clashes", async ({ page }) => {
  await signIn(page, "u-stu");
  await expect(page.getByRole("heading", { name: "Needs your attention" })).toBeVisible();
  await page.goto("/me/study");
  await page.getByRole("button", { name: "Enrol in planned units" }).click();
  await expect(page.getByText(/Complete this task first: Accept the updated Student Agreement/)).toBeVisible();
  await page.goto("/me");
  await page.getByRole("button", { name: "Review and accept" }).click();
  await expect(page.getByText(/Done: Accept the updated Student Agreement/)).toBeVisible();
  await page.goto("/me/study");
  await page.getByRole("button", { name: "Enrol in planned units" }).click();
  await expect(page.getByText(/Enrolled in ICT204, ICT205, ICT206, ICT207/)).toBeVisible();

  await page.goto("/me/timetable");
  await expect(page.getByText("Clashes with ICT201 tutorial")).toBeVisible();
  await page.getByRole("button", { name: "Switch to this time" }).first().click();
  await expect(page.getByText(/is now (Monday|Tuesday|Wednesday|Thursday|Friday)/)).toBeVisible();
});
