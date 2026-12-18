import { makeVisit } from "@workspace/core/telemetry/visit";
import type { VisitStorage } from "@workspace/core/telemetry/visit";
import { Effect } from "effect";

import { appStorage } from "@/lib/layers/mmkv";

const persistenceStorage: VisitStorage = {
  get: (key) => appStorage.getString(key),
  set: (key, value) => {
    appStorage.set(key, value);
  },
};

export const visit = Effect.runSync(makeVisit(persistenceStorage));
