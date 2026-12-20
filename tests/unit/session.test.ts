import { describe, expect, it, vi } from "vitest";
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("@/lib/db", () => ({ one: async () => null }));
const { encodeSession, decodeSession } = await import("@/lib/auth/session");

describe("session cookie", () => {
  it("round-trips a signed session", () => {
    expect(decodeSession(encodeSession("u-ceo"))).toBe("u-ceo");
  });
  it("rejects a tampered session", () => {
    const [body, mac] = encodeSession("u-stu").split(".");
    const forged = Buffer.from(JSON.stringify({ u: "u-ceo", exp: Date.now() + 1e6 })).toString("base64url");
    expect(decodeSession(`${forged}.${mac}`)).toBeNull();
    expect(decodeSession(`${body}.${mac[0] === "x" ? "y" : "x"}${mac.slice(1)}`)).toBeNull();
  });
  it("rejects an expired session", () => {
    const t = encodeSession("u-ceo", Date.now() - 9 * 3600 * 1000);
    expect(decodeSession(t)).toBeNull();
  });
});
