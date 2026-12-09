import { Effect, pipe } from "effect";
import { KeyValueStore } from "effect/persistence";
import * as SecureStore from "expo-secure-store";

const secureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
} as const satisfies SecureStore.SecureStoreOptions;

export interface SecureStoreLike {
  readonly getItem: (key: string) => string | null;
  readonly setItem: (key: string, value: string) => void;
  readonly deleteItemAsync: (key: string) => Promise<void>;
}

export const secureStore: SecureStoreLike = {
  getItem: (key) => SecureStore.getItem(key, secureStoreOptions),
  setItem: (key, value) => {
    SecureStore.setItem(key, value, secureStoreOptions);
  },
  deleteItemAsync: async (key) => {
    await SecureStore.deleteItemAsync(key, secureStoreOptions);
  },
};

interface SecureKeyValueStoreOptions {
  readonly knownKeys: readonly string[];
  readonly onReadFailure: (error: KeyValueStore.KeyValueStoreError) => void;
}

const toError = (method: string, key: string | undefined, cause: unknown) =>
  new KeyValueStore.KeyValueStoreError({
    method,
    ...(key !== undefined && { key }),
    message: `SecureStore ${method} failed${key === undefined ? "" : ` for key ${key}`}`,
    cause,
  });

export const makeSecureKeyValueStore = (
  storage: SecureStoreLike,
  { knownKeys, onReadFailure }: SecureKeyValueStoreOptions
) => {
  const reportReadFailure = (error: KeyValueStore.KeyValueStoreError) =>
    Effect.sync(() => {
      onReadFailure(error);
    });

  const get = (key: string) =>
    Effect.try({
      try: () => storage.getItem(key) ?? undefined,
      catch: (cause) => toError("get", key, cause),
    }).pipe(Effect.tapError(reportReadFailure));

  const remove = (key: string) =>
    Effect.tryPromise({
      try: async () => {
        await storage.deleteItemAsync(key);
      },
      catch: (cause) => toError("remove", key, cause),
    });

  const presentKeys = pipe(
    knownKeys,
    Effect.forEach((key) =>
      get(key).pipe(Effect.map((value) => (value === undefined ? [] : [key])))
    ),
    Effect.map((found) => found.flat())
  );

  return KeyValueStore.makeStringOnly({
    get,
    set: (key, value) =>
      Effect.try({
        try: () => {
          storage.setItem(key, value);
        },
        catch: (cause) => toError("set", key, cause),
      }),
    remove,
    clear: pipe(
      knownKeys,
      Effect.forEach((key) => remove(key)),
      Effect.asVoid
    ),
    size: presentKeys.pipe(Effect.map((present) => present.length)),
    keys: presentKeys,
  });
};
