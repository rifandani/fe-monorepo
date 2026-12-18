import { makeVisit, visitStorageKey } from "@workspace/core/telemetry/visit";
import type { VisitStorage } from "@workspace/core/telemetry/visit";
import { makeWebVisitLock } from "@workspace/core/telemetry/visit-lock";
import { Effect } from "effect";

const tabStorage: VisitStorage = {
  get: (key) => globalThis.sessionStorage.getItem(key) ?? undefined,
  set: (key, value) => {
    globalThis.sessionStorage.setItem(key, value);
  },
};

export const visit = Effect.runSync(
  makeVisit({ lock: makeWebVisitLock(visitStorageKey), storage: tabStorage })
);
