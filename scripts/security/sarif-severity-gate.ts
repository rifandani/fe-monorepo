#!/usr/bin/env bun
import { readFileSync } from "node:fs";

import { findBlockers, readSarif } from "./sarif-severity-gate-core.ts";

const [file] = process.argv.slice(2);
const minSeverity = Number(process.env.SAST_MIN_SECURITY_SEVERITY ?? "7.0");

if (file === undefined || file === "") {
  console.error(
    "Usage: bun scripts/security/sarif-severity-gate.ts <sarif-file>"
  );
  process.exit(2);
}

const sarif = readSarif(readFileSync(file, "utf-8"));

if (!sarif.ok) {
  console.error(
    `::error::SAST gate: ${file} is not a valid SARIF log:\n${sarif.error}`
  );
  process.exit(1);
}

const blockers = findBlockers(sarif.value, minSeverity);

if (blockers.length === 0) {
  console.log(
    `SAST gate passed (no findings with security-severity >= ${minSeverity}).`
  );
  process.exit(0);
}

console.error(
  `::error::SAST gate failed: ${blockers.length} finding(s) at/above security-severity ${minSeverity}`
);

for (const b of blockers) {
  console.error(
    `- ${b.ruleId} (severity=${b.severity ?? "none"}) @ ${b.file ?? "unknown file"}: ${b.message}`
  );
}

process.exit(1);
