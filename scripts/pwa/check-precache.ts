#!/usr/bin/env bun
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { checkPrecache } from "./check-precache-core.ts";

const worker = path.resolve(import.meta.dirname, "../../apps/spa/dist/sw.js");

if (!existsSync(worker)) {
  console.error(
    "check:precache: apps/spa/dist/sw.js does not exist. Run `bun spa build` first."
  );
  process.exit(1);
}

const verdict = checkPrecache(readFileSync(worker, "utf-8"));

if (verdict.ok) {
  console.log(verdict.message);
} else {
  console.error(verdict.message);
}

process.exit(verdict.ok ? 0 : 1);
