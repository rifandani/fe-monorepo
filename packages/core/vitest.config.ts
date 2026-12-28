import path from "node:path";

import { defineProject } from "vitest/config";

import { coreAliases } from "../../vitest.core-aliases.js";

const root = import.meta.dirname;

export default defineProject({
  resolve: {
    alias: {
      "@test/arbitraries": path.join(root, "../../vitest.arbitraries.ts"),
      "@test/msw": path.join(root, "../../vitest.msw.ts"),
      "@test/telemetry": path.join(root, "../../vitest.telemetry.ts"),
      ...coreAliases,
    },
  },
  test: {
    name: "core",
    include: ["src/**/*.unit.test.ts"],
    environment: "node",
    isolate: false,
    setupFiles: [
      path.join(root, "../../vitest.setup.ts"),
      path.join(root, "../../vitest.msw-setup.ts"),
    ],
  },
});
