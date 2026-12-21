import "server-only";
import fs from "node:fs";
import path from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { seed } from "@/db/seed";
import { seedPortal, seedPortalV2 } from "@/db/portal-seed";
import { migrate } from "@/lib/db-core";

/**
 * Data access for MIHE ONE.
 *
 * Development and demos run on PGlite — real PostgreSQL compiled to WASM, stored under DATA_DIR —
 * so the app starts with no external services. The SQL in db/migrations is plain PostgreSQL and is
 * applied unchanged to managed Postgres for staging and production (see docs/DEPLOYMENT_GUIDE.md).
 */
export type Db = Pick<PGlite, "query" | "exec">;
export type Tx = Transaction;

type GlobalWithDb = typeof globalThis & { __miheOneDb?: Promise<PGlite> };
const g = globalThis as GlobalWithDb;

async function open(): Promise<PGlite> {
  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), ".data/pglite");
  fs.mkdirSync(dataDir, { recursive: true });
  const db = new PGlite(dataDir);
  await migrate(db);
  const seeded = await db.query<{ n: number }>(`select count(*)::int as n from users`);
  if (seeded.rows[0].n === 0) await seed(db);
  else await db.transaction(async (t) => { await seedPortal(t); await seedPortalV2(t); }); // databases created before these portal features existed
  return db;
}

export function getDb(): Promise<PGlite> {
  if (!g.__miheOneDb) {
    g.__miheOneDb = open().catch((err) => {
      g.__miheOneDb = undefined;
      throw err;
    });
  }
  return g.__miheOneDb;
}

export async function rows<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const db = await getDb();
  return (await db.query<T>(sql, params)).rows;
}

export async function one<T>(sql: string, params: unknown[] = []): Promise<T | null> {
  return (await rows<T>(sql, params))[0] ?? null;
}

export async function tx<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  const db = await getDb();
  return db.transaction(fn);
}
