import {
  persistenceKeys,
  storedSessionSchema,
} from "@workspace/core/persistence/persistence";
import { Schema } from "effect";

import type { MmkvLike } from "@/lib/layers/mmkv";
import type { SecureStoreLike } from "@/lib/layers/secure-store";

export const installMarkerKey = "app-install.v1" as const;

const encodeStoredSession = Schema.encodeSync(
  Schema.fromJsonString(Schema.toCodecJson(storedSessionSchema))
);

type InstallReset = "kept" | "reset" | "failed";

export const resetSessionOnNewInstall = (
  local: Pick<MmkvLike, "delete" | "getString" | "set">,
  secure: Pick<SecureStoreLike, "setItem">,
  onFailure: (cause: unknown) => void
): InstallReset => {
  if (local.getString(installMarkerKey) !== undefined) {
    return "kept";
  }

  local.delete(persistenceKeys.session);

  try {
    secure.setItem(persistenceKeys.session, encodeStoredSession(null));
  } catch (error) {
    onFailure(error);

    return "failed";
  }

  local.set(installMarkerKey, "1");

  return "reset";
};
