import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { migrate } from "@/lib/db-core";
import { seed } from "@/db/seed";

const dir = process.env.DATA_DIR || path.join(process.cwd(), ".data/pglite");
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const db = new PGlite(dir);
await migrate(db);
await seed(db);
const counts = await db.query(`select (select count(*) from students) students, (select count(*) from cases) cases, (select count(*) from tasks) tasks, (select count(*) from approvals) approvals, (select count(*) from workflow_executions) executions, (select string_agg(status||':'||n, ' ') from (select status, count(*) n from workflow_executions group by 1) s) statuses`);
console.log(counts.rows[0]);
await db.close();
