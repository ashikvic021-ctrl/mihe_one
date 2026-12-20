import fs from "node:fs";
import path from "node:path";
import type { PGlite } from "@electric-sql/pglite";

export async function migrate(db: PGlite) {
  await db.exec(`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`);
  const dir = path.join(process.cwd(), "db/migrations");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  let appliedAny = false;
  for (const file of files) {
    const done = await db.query(`select 1 from schema_migrations where name = $1`, [file]);
    if (done.rows.length) continue;
    await db.transaction(async (tx) => {
      await tx.exec(fs.readFileSync(path.join(dir, file), "utf8"));
      await tx.query(`insert into schema_migrations(name) values ($1)`, [file]);
    });
    appliedAny = true;
  }
  return appliedAny;
}

