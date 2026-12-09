import path from "node:path";

export interface Verdict {
  readonly passed: boolean;
  readonly summary: string;
}

export const isSkipped = (file: string) =>
  file
    .split("/")
    .some(
      (segment, index) =>
        segment.startsWith(".") ||
        segment === "node_modules" ||
        (index === 0 && segment === "repos")
    );

export const moduleName = (file: string) =>
  path.posix.basename(file).split(".")[0] ?? "";
