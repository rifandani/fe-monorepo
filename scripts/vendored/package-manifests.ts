import path from "node:path";

const PACKAGE_MANIFESTS = new Set([
  "bun.lock",
  "bun.lockb",
  "npm-shrinkwrap.json",
  "package-lock.json",
  "package.json",
  "pnpm-lock.yaml",
  "yarn.lock",
]);

export const packageManifests = (files: readonly string[]): string[] =>
  files.filter((file) => PACKAGE_MANIFESTS.has(path.posix.basename(file)));
