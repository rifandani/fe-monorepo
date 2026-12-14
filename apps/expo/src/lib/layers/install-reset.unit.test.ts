import { describe, expect, it } from "@effect/vitest";
import {
  persistenceKeys,
  storedSessionSchema,
} from "@workspace/core/persistence/persistence";
import { Effect, Option, Schema } from "effect";
import { KeyValueStore } from "effect/persistence";

import { installMarkerKey, resetSessionOnNewInstall } from "./install-reset";
import type { MmkvLike } from "./mmkv";

const keychainSession = JSON.stringify({
  accessToken: "access",
  email: "ada@example.com",
  firstName: "Ada",
  gender: "female",
  id: 1,
  image: "https://example.com/ada.png",
  lastName: "Lovelace",
  refreshToken: "refresh",
  username: "ada",
});

describe("resetSessionOnNewInstall", () => {
  it.effect(
    "should leave no Session from an earlier install on the first start",
    () =>
      Effect.gen(function* () {
        const local = memoryMmkv();
        const keychain = memoryKeychain();
        keychain.setItem(persistenceKeys.session, keychainSession);

        const result = resetSessionOnNewInstall(local, keychain, rethrow);

        expect(result).toBe("reset");
        const storedSession = yield* readStoredSession(keychain);
        expect(storedSession).toEqual(Option.some(null));
      })
  );

  it("should delete the Session that older versions kept in MMKV", () => {
    const local = memoryMmkv();
    local.set(persistenceKeys.session, keychainSession);

    resetSessionOnNewInstall(local, memoryKeychain(), rethrow);

    expect(local.getString(persistenceKeys.session)).toBeUndefined();
  });

  it("should keep the Session on every later start", () => {
    const local = memoryMmkv();
    const keychain = memoryKeychain();
    resetSessionOnNewInstall(local, keychain, rethrow);
    keychain.setItem(persistenceKeys.session, keychainSession);

    const result = resetSessionOnNewInstall(local, keychain, rethrow);

    expect(result).toBe("kept");
    expect(keychain.getItem(persistenceKeys.session)).toBe(keychainSession);
  });

  it("should try again on the next start when the Keychain write fails", () => {
    const local = memoryMmkv();
    const failures: unknown[] = [];

    const lockedKeychain = {
      setItem: () => {
        throw new Error("User interaction is not allowed.");
      },
    };

    const result = resetSessionOnNewInstall(local, lockedKeychain, (cause) => {
      failures.push(cause);
    });

    expect(result).toBe("failed");
    expect(failures).toHaveLength(1);
    expect(local.getString(installMarkerKey)).toBeUndefined();
  });

  it.effect.prop(
    "should always leave no Session, whatever the Keychain held before",
    [Schema.String],
    ([earlierValue]) =>
      Effect.gen(function* () {
        const keychain = memoryKeychain();
        keychain.setItem(persistenceKeys.session, earlierValue);

        resetSessionOnNewInstall(memoryMmkv(), keychain, rethrow);

        const storedSession = yield* readStoredSession(keychain);
        expect(storedSession).toEqual(Option.some(null));
      })
  );
});

const rethrow = (cause: unknown) => {
  throw cause;
};

const decodeString = Schema.decodeUnknownSync(Schema.String);

const memoryMmkv = (): Pick<MmkvLike, "delete" | "getString" | "set"> => {
  const memory = new Map<string, string>();

  return {
    delete: (key) => {
      memory.delete(key);
    },
    getString: (key) => memory.get(key),
    set: (key, value) => {
      memory.set(key, decodeString(value));
    },
  };
};

const memoryKeychain = () => {
  const memory = new Map<string, string>();

  return {
    getItem: (key: string) => memory.get(key),
    setItem: (key: string, value: string) => {
      memory.set(key, value);
    },
  };
};

const readStoredSession = (keychain: ReturnType<typeof memoryKeychain>) =>
  KeyValueStore.toSchemaStore(
    KeyValueStore.makeStringOnly({
      get: (key) => Effect.sync(() => keychain.getItem(key)),
      set: () => Effect.void,
      remove: () => Effect.void,
      clear: Effect.void,
      size: Effect.succeed(0),
      keys: Effect.succeed([]),
    }),
    storedSessionSchema
  ).get(persistenceKeys.session);
