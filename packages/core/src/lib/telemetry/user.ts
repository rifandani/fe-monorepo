import type { SessionStore } from "@workspace/core/session/session-machine";
import type { TelemetryAttributeSource } from "@workspace/core/telemetry/enrichment";

export type UserAttributes = Readonly<{ "user.id"?: string }>;

export const userAttributes =
  ({ registry, sessionAtom }: SessionStore): TelemetryAttributeSource =>
  (): UserAttributes => {
    const session = registry.get(sessionAtom);

    return session === null ? {} : { "user.id": String(session.id) };
  };

export interface TelemetryUser {
  readonly identify: (id: string) => void;
  readonly clear: () => void;
}

export const followSessionUser = (
  { registry, sessionAtom }: SessionStore,
  user: TelemetryUser
): (() => void) => {
  let identified = false;

  return registry.subscribe(
    sessionAtom,
    (session) => {
      if (session !== null) {
        identified = true;
        user.identify(String(session.id));

        return;
      }

      if (identified) {
        identified = false;
        user.clear();
      }
    },
    { immediate: true }
  );
};
