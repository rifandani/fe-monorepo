import { defineProject } from "vitest/config";

export default defineProject({
  test: {
    name: "rozenite-feature-flags-plugin",
    include: ["src/**/*.unit.test.ts"],
    environment: "node",
    isolate: false,
  },
});
