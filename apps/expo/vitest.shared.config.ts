import { configDefaults, defineProject } from "vitest/config";

import expoConfig, { statelessTests } from "./vitest.config.js";

export default defineProject({
  ...expoConfig,
  test: {
    ...expoConfig.test,
    name: "expo-shared",
    include: statelessTests,
    exclude: configDefaults.exclude,
    isolate: false,
  },
});
