// Regenerates the tables in docs/MODULE_CATALOGUE.md, PERMISSION_MATRIX.md and WORKFLOW_CATALOGUE.md from code.
import fs from "node:fs";
import { MODULES, DOMAINS } from "@/lib/modules";
import { PERMISSIONS, ROLES } from "@/lib/auth/permissions";
import { WORKFLOWS } from "@/db/workflows";
import { STEP_LABELS } from "@/lib/workflow/engine";

const status = { live: "✅ Stage 1 live", foundation: "🟡 Foundation", planned: "⚪ Planned" } as const;
let m = `# Module catalogue\n\n_Generated from \`lib/modules.ts\` by \`npm run docs\`. Status is honest: "live" means a working, persisted, permission-checked and audited slice exists; it does not mean the module is complete._\n\n`;
for (const d of DOMAINS) {
  const mods = MODULES.filter((x) => x.domain === d.key);
  if (!mods.length) continue;
  m += `## ${d.name} — ${d.tagline}\n\n| # | Module | Status | Release | Scope in this build |\n|---|---|---|---|---|\n`;
  for (const x of mods) m += `| ${String(x.no).padStart(2, "0")} | ${x.name} | ${status[x.status]} | R${x.release} | ${x.scope} |\n`;
  m += "\n";
}
m += `**Totals:** ${MODULES.filter((x) => x.status === "live").length} live · ${MODULES.filter((x) => x.status === "foundation").length} foundation · ${MODULES.filter((x) => x.status === "planned").length} planned.\n`;
fs.writeFileSync("docs/MODULE_CATALOGUE.md", m);

const roles = Object.entries(ROLES);
let p = `# Permission matrix\n\n_Generated from \`lib/auth/permissions.ts\` by \`npm run docs\`. Every permission is checked on the server (page loaders, server actions, search). Hiding navigation is never the control._\n\n| Permission | Meaning | ${roles.map(([, r]) => r.label).join(" | ")} |\n|---|---|${roles.map(() => ":-:").join("|")}|\n`;
for (const [key, label] of Object.entries(PERMISSIONS)) p += `| \`${key}\` | ${label} | ${roles.map(([, r]) => ((r.permissions as readonly string[]).includes(key) ? "●" : "")).join(" | ")} |\n`;
p += `\n## Record- and field-level rules\n\n- **Students** see only their own record, cases and fees (\`self.portal\`); every staff source is closed to them.\n- **Confidential wellbeing interventions** are returned with their text redacted unless the viewer holds \`students.confidential\` (Student Success only).\n- **Sensitive service categories** (wellbeing, complaints) are filtered out of lists, search and Student 360 unless the viewer holds \`connect.sensitive\`.\n- **Fee accounts** require \`students.finance\`.\n- **Approvals** can only be decided by a holder of the approval's permission who is not the requester (maker-checker, also enforced by a database constraint).\n- **Student internal notes** on cases are never returned to the student.\n- **Viewing a Student 360 record** writes a \`student.viewed\` audit entry.\n`;
fs.writeFileSync("docs/PERMISSION_MATRIX.md", p);

let w = `# Workflow catalogue\n\n_Generated from \`db/workflows.ts\` by \`npm run docs\`._\n\nEvery workflow is data: a trigger event, an automation authority level (L1–L4), an owner and ordered steps. Step types: ${Object.values(STEP_LABELS).join(", ")}. Any step may carry a \`when\` condition.\n\n`;
for (const x of WORKFLOWS) {
  w += `## ${x.name} (\`${x.id}\`)\n\n${x.description}\n\n- **Trigger:** \`${x.trigger_event}\`\n- **Authority level:** ${x.automation_level}\n- **Owner:** ${x.owner_department}\n- **Steps:**\n`;
  x.steps.forEach((s, i) => { w += `  ${i + 1}. ${STEP_LABELS[s.type]}${"title" in s ? ` — “${s.title}”` : "integration" in s ? ` — ${s.integration}: ${s.operation}` : ""}${s.when ? ` _(only if ${s.when.path} = ${String(s.when.equals)})_` : ""}\n`; });
  w += "\n";
}
fs.writeFileSync("docs/WORKFLOW_CATALOGUE.md", w);
console.log("docs generated");
