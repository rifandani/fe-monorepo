import path from "node:path";

import { defineProject } from "vitest/config";

const root = import.meta.dirname;

export default defineProject({
  test: {
    name: "scripts",
    include: ["**/*.unit.test.ts"],
    environment: "node",
    isolate: false,
    setupFiles: [path.join(root, "../vitest.setup.ts")],
  },
});
