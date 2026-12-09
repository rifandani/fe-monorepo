import { toLocale } from "@workspace/core/i18n/locale";
import { makePersistence } from "@workspace/core/persistence/persistence";
import { KeyValueStore } from "effect/persistence";

const storage = KeyValueStore.layerStorage(() => localStorage);

export const persistence = makePersistence(
  { session: storage, preferences: storage },
  { defaultLocale: () => toLocale(navigator.language) }
);
