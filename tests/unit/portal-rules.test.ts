import { describe, expect, it } from "vitest";
import { earnedSoFar, gpaOf, neededOnRemaining, overlaps, withdrawalTiming } from "@/lib/portal-rules";
import { minutesUntilClass } from "@/lib/portal-time";

describe("My MIHE academic rules", () => {
  it("calculates GPA on the 7-point scale and ignores ungraded units", () => {
    expect(gpaOf(["HD", "D", "C", "P"])).toBe(5.5);
    expect(gpaOf(["HD", "", "WN"])).toBe(7);
    expect(gpaOf([])).toBe(0);
  });
  it("detects clashes only for overlapping times on the same day", () => {
    const a = { weekday: 2, starts: "11:00", ends: "13:00" };
    expect(overlaps(a, { weekday: 2, starts: "12:00", ends: "14:00" })).toBe(true);
    expect(overlaps(a, { weekday: 2, starts: "13:00", ends: "15:00" })).toBe(false);
    expect(overlaps(a, { weekday: 3, starts: "11:00", ends: "13:00" })).toBe(false);
  });
  it("applies census and last-withdrawal dates", () => {
    const p = { census_on: "2026-12-01", last_withdraw_on: "2027-01-10" };
    expect(withdrawalTiming("2026-12-01", p)).toBe("before_census");
    expect(withdrawalTiming("2026-12-20", p)).toBe("after_census");
    expect(withdrawalTiming("2027-01-11", p)).toBe("too_late");
  });
  it("works out the average needed on the remaining assessments", () => {
    const items = [{ weight: 50, mark: 60 }, { weight: 50, mark: null }];
    expect(earnedSoFar(items)).toBe(30);
    expect(neededOnRemaining(items, 50)).toBe(40);
    expect(neededOnRemaining(items, 80)).toBe(100);
    expect(neededOnRemaining(items, 90)).toBe(120);
    expect(neededOnRemaining([{ weight: 100, mark: 70 }], 50)).toBeNull();
  });
  it("counts time to the next weekly class in Melbourne time", () => {
    // Monday 30 Nov 2026, 09:00 in Melbourne (AEDT, UTC+11) = Sunday 29 Nov 22:00 UTC.
    const mon9 = new Date("2026-11-29T22:00:00Z");
    expect(minutesUntilClass(1, "09:30", mon9)).toBe(30);
    expect(minutesUntilClass(1, "08:00", mon9)).toBe(7 * 1440 - 60);
  });
});
