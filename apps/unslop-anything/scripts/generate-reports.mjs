import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const samples = ["dashboard", "home", "landing"];
const outDir = path.join(root, "src", "data", "reports");

fs.mkdirSync(outDir, { recursive: true });

for (const id of samples) {
  const fixture = path.join(root, "fixtures", id, "before.tsx");
  const proc = spawnSync(
    "bunx",
    ["unslop-anything", "detect", fixture, "--json", "--platform", "web"],
    { cwd: root, encoding: "utf8" },
  );
  if (proc.status !== 0 && proc.status !== 2) {
    console.error(proc.stderr || proc.stdout);
    process.exit(1);
  }
  const json = JSON.parse(proc.stdout);
  const summary = {
    sampleId: id,
    generatedAt: new Date().toISOString(),
    detectorVersion: "unslop-anything@3.2.0",
    ...json,
    ruleIds: [...new Set(json.findings.map((f) => f.rule))],
    counts: {
      critical: json.findings.filter((f) => f.severity === "critical").length,
      noticeable: json.findings.filter((f) => f.severity === "noticeable").length,
      minor: json.findings.filter((f) => f.severity === "minor").length,
      total: json.findings.length,
    },
  };
  fs.writeFileSync(
    path.join(outDir, `${id}.json`),
    `${JSON.stringify(summary, null, 2)}\n`,
  );
  console.log(`${id}: ${summary.counts.total} findings`);
}