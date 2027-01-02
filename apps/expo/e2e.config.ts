import { mobile } from "@e2e-dev/mobile";
import type { E2EConfig } from "e2e";

const isDev = process.env.IS_DEV === "true";

const bundleId =
  process.env.E2E_APP_ID ??
  (isDev ? "com.rifandani.expoapp.development" : "com.rifandani.expoapp");

const iosDevLaunchArguments = [
  "--initialUrl",
  "http://localhost:8081",
  "-EXDevMenuShowsAtLaunch",
  "NO",
  "-EXDevMenuIsOnboardingFinished",
  "YES",
  "-EXDevMenuShowFloatingActionButton",
  "NO",
];

const iosApp = isDev
  ? {
      bundleId,
      launchArguments: iosDevLaunchArguments,
      permissions: "all" as const,
    }
  : {
      bundleId,
      permissions: "all" as const,
    };

export default {
  cache: "off",
  retries: 0,
  targets: [
    {
      app: {
        bundleId,
        permissions: "all",
      },
      engine: mobile({ platform: "android" }),
      name: "android",
    },
    {
      app: iosApp,
      engine: mobile({ platform: "ios" }),
      name: "ios",
    },
  ],
  tests: "e2e/**/*.e2e.ts",
  workers: 1,
} satisfies E2EConfig;
