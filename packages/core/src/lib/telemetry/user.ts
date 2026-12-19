import type { SessionStore } from "@workspace/core/session/session-machine";
import type { TelemetryAttributeSource } from "@workspace/core/telemetry/enrichment";

export type UserAttributes = Readonly<{ "user.id"?: string }>;

export const userAttributes =
  ({ registry, sessionAtom }: SessionStore): TelemetryAttributeSource =>
  (): UserAttributes => {
    const session = registry.get(sessionAtom);

    return session === null ? {} : { "user.id": String(session.id) };
  };
