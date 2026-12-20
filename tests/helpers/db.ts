import { PGlite } from "@electric-sql/pglite";
import { migrate } from "@/lib/db-core";
import { seed } from "@/db/seed";

export async function freshDb(withSeed = true) {
  const db = new PGlite();
  await migrate(db);
  if (withSeed) await seed(db);
  return db;
}
