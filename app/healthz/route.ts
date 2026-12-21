import { getDb } from "@/lib/db";

/** Liveness for the demo host: confirms the database opens. Returns no data. */
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await (await getDb()).query("select 1");
    return new Response("ok", { headers: { "Cache-Control": "no-store" } });
  } catch {
    return new Response("unavailable", { status: 503 });
  }
}
