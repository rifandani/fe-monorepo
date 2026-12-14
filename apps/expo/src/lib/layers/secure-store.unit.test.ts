import { describe, expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";
import { KeyValueStore } from "effect/persistence";
import type { SecureStoreOptions } from "expo-secure-store";
import { vi } from "vitest";

import { makeSecureKeyValueStore, secureStore } from "./secure-store";
import type { SecureStoreLike } from "./secure-store";

interface NativeCall {
  readonly name: string;
  readonly options: SecureStoreOptions | undefined;
}

const { nativeCalls } = vi.hoisted(() => {
  const calls: NativeCall[] = [];

  return { nativeCalls: calls };
});

vi.mock("expo-secure-store", () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 6,
  getItem: (_key: string, options?: SecureStoreOptions) => {
    nativeCalls.push({ name: "getItem", options });

    return null;
  },
  setItem: (_key: string, _value: string, options?: SecureStoreOptions) => {
    nativeCalls.push({ name: "setItem", options });
  },
  deleteItemAsync: async (_key: string, options?: SecureStoreOptions) => {
    nativeCalls.push({ name: "deleteItemAsync", options });
    await Promise.resolve();
  },
}));

const sessionKey = "app-user.v1";

describe("secureStore", () => {
  it("should keep every item readable after the first unlock, on this device only", async () => {
    nativeCalls.length = 0;

    secureStore.getItem(sessionKey);
    secureStore.setItem(sessionKey, "{}");
    await secureStore.deleteItemAsync(sessionKey);

    expect(nativeCalls).toEqual([
      { name: "getItem", options: { keychainAccessible: 6 } },
      { name: "setItem", options: { keychainAccessible: 6 } },
      { name: "deleteItemAsync", options: { keychainAccessible: 6 } },
    ]);
  });
});

describe("makeSecureKeyValueStore", () => {
  it.effect("should return undefined for a missing key", () =>
    Effect.gen(function* () {
      const store = storeOn(memorySecureStore());

      const value = yield* store.get(sessionKey);

      expect(value).toBeUndefined();
    })
  );

  it.effect("should read back a value that it set", () =>
    Effect.gen(function* () {
      const store = storeOn(memorySecureStore());

      yield* store.set(sessionKey, '{"username":"ada"}');

      const storedValue = yield* store.get(sessionKey);
      expect(storedValue).toBe('{"username":"ada"}');
    })
  );

  it.effect("should remove a key", () =>
    Effect.gen(function* () {
      const store = storeOn(memorySecureStore());
      yield* store.set(sessionKey, "{}");

      yield* store.remove(sessionKey);

      const storedValue = yield* store.get(sessionKey);
      expect(storedValue).toBeUndefined();
    })
  );

  it.effect("should list only the known keys that hold an item", () =>
    Effect.gen(function* () {
      const store = makeSecureKeyValueStore(memorySecureStore(), {
        knownKeys: [sessionKey, "app-other.v1"],
        onReadFailure: ignoreFailure,
      });

      yield* store.set(sessionKey, "{}");

      const keys = yield* store.keys;

      expect(keys).toEqual([sessionKey]);
      const size = yield* store.size;
      expect(size).toBe(1);
    })
  );

  it.effect("should remove every known key on clear", () =>
    Effect.gen(function* () {
      const store = storeOn(memorySecureStore());
      yield* store.set(sessionKey, "{}");

      yield* store.clear;

      const isEmpty = yield* store.isEmpty;
      expect(isEmpty).toBe(true);
    })
  );

  it.effect(
    "should report a failed read and keep the item for a later start",
    () =>
      Effect.gen(function* () {
        const memory = memorySecureStore();
        memory.setItem(sessionKey, "{}");
        const reported: KeyValueStore.KeyValueStoreError[] = [];

        const store = makeSecureKeyValueStore(lockedOn(memory), {
          knownKeys: [sessionKey],
          onReadFailure: (error) => {
            reported.push(error);
          },
        });

        const error = yield* Effect.flip(store.get(sessionKey));

        expect(error).toBeInstanceOf(KeyValueStore.KeyValueStoreError);
        expect(error).toMatchObject({
          method: "get",
          key: sessionKey,
          message: `SecureStore get failed for key ${sessionKey}`,
        });
        expect(reported).toEqual([error]);
        expect(memory.getItem(sessionKey)).toBe("{}");
      })
  );

  it.effect("should fail a remove when the Keystore cannot delete", () =>
    Effect.gen(function* () {
      const store = storeOn({
        ...memorySecureStore(),
        deleteItemAsync: async () => {
          await Promise.reject(new Error("keystore invalidated"));
        },
      });

      const error = yield* Effect.flip(store.remove(sessionKey));

      expect(error).toMatchObject({
        method: "remove",
        key: sessionKey,
        message: `SecureStore remove failed for key ${sessionKey}`,
      });
    })
  );

  it.effect(
    "should fail a set when the Keystore cannot write, and keep the old item",
    () =>
      Effect.gen(function* () {
        const memory = memorySecureStore();
        memory.setItem(sessionKey, '{"username":"ada"}');
        const store = storeOn(readOnlyOn(memory));

        const error = yield* Effect.flip(store.set(sessionKey, "{}"));

        expect(error).toMatchObject({
          method: "set",
          key: sessionKey,
          message: `SecureStore set failed for key ${sessionKey}`,
        });
        expect(memory.getItem(sessionKey)).toBe('{"username":"ada"}');
      })
  );

  it.effect.prop(
    "should always read back the last value set for a known key",
    [Schema.Array(Schema.String)],
    ([values]) =>
      Effect.gen(function* () {
        const store = storeOn(memorySecureStore());

        for (const value of values) {
          yield* store.set(sessionKey, value);
        }

        const storedValue = yield* store.get(sessionKey);
        expect(storedValue).toBe(values.at(-1));
      })
  );
});

const ignoreFailure = () => {};

const storeOn = (storage: SecureStoreLike) =>
  makeSecureKeyValueStore(storage, {
    knownKeys: [sessionKey],
    onReadFailure: ignoreFailure,
  });

const memorySecureStore = (): SecureStoreLike => {
  const memory = new Map<string, string>();

  return {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => {
      memory.set(key, value);
    },
    deleteItemAsync: async (key) => {
      memory.delete(key);
      await Promise.resolve();
    },
  };
};

const lockedOn = (storage: SecureStoreLike): SecureStoreLike => ({
  ...storage,
  getItem: () => {
    throw new Error("User interaction is not allowed.");
  },
});

const readOnlyOn = (storage: SecureStoreLike): SecureStoreLike => ({
  ...storage,
  setItem: () => {
    throw new Error("Keystore key is invalidated.");
  },
});
