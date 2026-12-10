import { toLocale } from "@workspace/core/i18n/locale";
import {
  makePersistence,
  persistenceKeys,
} from "@workspace/core/persistence/persistence";
import { Layer } from "effect";
import { KeyValueStore } from "effect/persistence";
import { getLocales } from "expo-localization";

import { resetSessionOnNewInstall } from "@/lib/layers/install-reset";
import { appStorage, makeMmkvKeyValueStore } from "@/lib/layers/mmkv";
import {
  makeSecureKeyValueStore,
  secureStore,
} from "@/lib/layers/secure-store";
import { logger } from "@/utils/logger";

resetSessionOnNewInstall(appStorage, secureStore, (cause) => {
  logger.warn("session.installReset", cause);
});

export const persistence = makePersistence(
  {
    session: Layer.sync(KeyValueStore.KeyValueStore, () =>
      makeSecureKeyValueStore(secureStore, {
        knownKeys: [persistenceKeys.session],
        onReadFailure: (error) => {
          logger.warn("session.read", error);
        },
      })
    ),
    preferences: Layer.sync(KeyValueStore.KeyValueStore, () =>
      makeMmkvKeyValueStore(appStorage)
    ),
  },
  { defaultLocale: () => toLocale(getLocales()[0]?.languageTag) }
);
