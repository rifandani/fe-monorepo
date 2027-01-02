import { mobile } from "@e2e-dev/mobile";
import type { E2EConfig } from "e2e";

const isDev = process.env.IS_DEV === "true";

const bundleId =
  process.env.E2E_APP_ID ??
  (isDev ? "com.rifandani.expoapp.development" : "com.rifandani.expoapp");

const parseDevices = (value: string | undefined) => {
  const devices = (value ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  return devices.length > 0 ? devices : undefined;
};

const androidDevices = parseDevices(process.env.E2E_ANDROID_DEVICES);
const iosDevices = parseDevices(process.env.E2E_IOS_DEVICES);

const workers = Math.max(
  1,
  androidDevices?.length ?? 1,
  iosDevices?.length ?? 1
);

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
    }
  : {
      bundleId,
    };

const androidEngine =
  androidDevices === undefined
    ? mobile({ platform: "android", transition: 150 })
    : mobile({ device: androidDevices, platform: "android", transition: 150 });

const iosEngine =
  iosDevices === undefined
    ? mobile({ platform: "ios", transition: 150 })
    : mobile({ device: iosDevices, platform: "ios", transition: 150 });

export default {
  cache: "off",
  retries: 0,
  targets: [
    {
      app: {
        bundleId,
      },
      engine: androidEngine,
      name: "android",
    },
    {
      app: iosApp,
      engine: iosEngine,
      name: "ios",
    },
  ],
  tests: "e2e/**/*.e2e.ts",
  workers,
} satisfies E2EConfig;
