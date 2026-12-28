import path from "node:path";

import { configDefaults, defineProject } from "vitest/config";

import { coreAliases } from "../../vitest.core-aliases.js";

const root = import.meta.dirname;

export const statelessTests = [
  "src/features/user/api.unit.test.ts",
  "src/features/user/queries.unit.test.ts",
  "src/features/user/utils/profile-header.unit.test.ts",
  "src/lib/feature-flags/registry.unit.test.ts",
  "src/lib/feature-flags/resolve-enabled.unit.test.ts",
  "src/lib/layers/install-reset.unit.test.ts",
  "src/utils/date.unit.test.ts",
  "src/utils/navigation-telemetry.unit.test.ts",
  "src/utils/theme.unit.test.ts",
  "src/utils/toast.unit.test.ts",
  "src/utils/visit-activity.unit.test.ts",
];

export default defineProject({
  resolve: {
    alias: {
      "@": path.join(root, "src"),
      "@test/arbitraries": path.join(root, "../../vitest.arbitraries.ts"),
      "@test/msw": path.join(root, "../../vitest.msw.ts"),
      "@test/telemetry": path.join(root, "../../vitest.telemetry.ts"),
      ...coreAliases,
    },
  },
  test: {
    name: "expo",
    include: ["src/**/*.unit.test.ts"],
    exclude: [...configDefaults.exclude, ...statelessTests],
    environment: "node",
    setupFiles: [
      path.join(root, "../../vitest.setup.ts"),
      path.join(root, "../../vitest.msw-setup.ts"),
    ],
  },
});
