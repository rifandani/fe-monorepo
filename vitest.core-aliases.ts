import path from "node:path";

import { Record } from "effect";

import corePackage from "./packages/core/package.json" with { type: "json" };

export const coreAliases = Record.mapEntries(
  corePackage.exports,
  (target, specifier) => [
    `@workspace/core/${specifier.slice(2, -2)}`,
    path.resolve(
      import.meta.dirname,
      "packages/core",
      target.slice(0, target.indexOf("*"))
    ),
  ]
);
