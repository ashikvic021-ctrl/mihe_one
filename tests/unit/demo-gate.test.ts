import { afterEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { passwordFrom, proxy } from "@/proxy";

const basic = (user: string, pass: string) => `Basic ${btoa(`${user}:${pass}`)}`;
const req = (auth?: string) => new NextRequest("http://localhost/login", { headers: auth ? { authorization: auth } : {} });

describe("private demo gate", () => {
  afterEach(() => { delete process.env.DEMO_ACCESS_CODE; });

  it("does nothing when no access code is configured", () => {
    expect(proxy(req()).status).toBe(200);
  });

  it("asks for the access code when one is configured", () => {
    process.env.DEMO_ACCESS_CODE = "open-sesame";
    const res = proxy(req());
    expect(res.status).toBe(401);
    expect(res.headers.get("WWW-Authenticate")).toContain("Basic");
    expect(proxy(req(basic("staff", "wrong"))).status).toBe(401);
  });

  it("lets the right code through with any user name", () => {
    process.env.DEMO_ACCESS_CODE = "open-sesame";
    expect(proxy(req(basic("anyone", "open-sesame"))).status).toBe(200);
  });

  it("reads passwords that contain colons and rejects malformed headers", () => {
    expect(passwordFrom(basic("u", "a:b"))).toBe("a:b");
    expect(passwordFrom("Bearer x")).toBeNull();
    expect(passwordFrom("Basic !!!")).toBeNull();
    expect(passwordFrom(null)).toBeNull();
  });
});
