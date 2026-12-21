import { clearIdentity, identify } from "@maple-dev/effect-sdk/client";
import { deploymentEnvironmentAttributes } from "@workspace/core/telemetry/deployment-environment";
import {
  followSessionUser,
  userAttributes,
} from "@workspace/core/telemetry/user";
import { Option } from "effect";

import { env } from "@/lib/layers/env";
import {
  mapleSessionAttributes,
  renewMapleSession,
} from "@/lib/layers/maple-session";
import { makeMapleTelemetry } from "@/lib/layers/maple-telemetry";
import { navigation } from "@/lib/layers/navigation";
import { persistence } from "@/lib/layers/persistence";
import { SERVICE_NAME, SERVICE_VERSION } from "@/shared/constants/global";

const browserAttributes = () => ({
  "browser.language": globalThis.navigator?.language ?? "unknown",
  "user_agent.original": globalThis.navigator?.userAgent ?? "unknown",
});

const sessionStorageOfTab = () => globalThis.sessionStorage;

followSessionUser(persistence, {
  identify,
  clear: () => {
    renewMapleSession({
      storage: sessionStorageOfTab,
      signalInput: () => {
        document.documentElement.dispatchEvent(new Event("input"));
      },
    });
    clearIdentity();
  },
});

export const TelemetryLive = makeMapleTelemetry({
  maple: {
    serviceName: SERVICE_NAME,
    serviceVersion: SERVICE_VERSION,
    environment: deploymentEnvironmentAttributes({
      development: import.meta.env.DEV,
      target: import.meta.env.VITE_VERCEL_ENV,
    })["deployment.environment.name"],
    endpoint: env.otelEndpoint,
    ingestKey: Option.getOrUndefined(env.mapleIngestKey),
    attributes: browserAttributes(),
    emitSessionMeta: true,
    replay: { enabled: true, maskAllInputs: true },
    webVitals: true,
    captureGlobalErrors: true,
  },
  logAttributes: [
    mapleSessionAttributes(sessionStorageOfTab),
    userAttributes(persistence),
  ],
  parent: navigation.parent,
});
