import { fc, it } from "@fast-check/vitest";
import { beforeEach, describe, expect, vi } from "vitest";

import {
  featureFlagStore,
  featureFlagStoreName,
} from "@/lib/feature-flags/feature-flag-store";
import { featureFlagIds } from "@/lib/feature-flags/registry";

const { MockMMKV, mmkvEntries } = vi.hoisted(() => {
  const entries = new Map<string, string>();

  const instance = {
    clearAll: () => {
      entries.clear();
    },
    delete: (key: string) => {
      entries.delete(key);
    },
    getAllKeys: () => [...entries.keys()],
    getString: (key: string) => entries.get(key),
    set: (key: string, value: string) => {
      entries.set(key, value);
    },
  };

  const mmkvCtor = function mmkvCtor() {
    return instance;
  };

  return { MockMMKV: vi.fn(mmkvCtor), mmkvEntries: entries };
});

vi.mock("react-native-mmkv", () => ({ MMKV: MockMMKV }));

vi.mock("expo-secure-store", () => {
  const keychain = new Map<string, string>();

  return {
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 6,
    getItem: (key: string) => keychain.get(key) ?? null,
    setItem: (key: string, value: string) => {
      keychain.set(key, value);
    },
    deleteItemAsync: async (key: string) => {
      keychain.delete(key);
      await Promise.resolve();
    },
  };
});

vi.mock("expo-localization", () => ({
  getLocales: () => [{ languageTag: "en-US" }],
}));

beforeEach(() => {
  featureFlagStore.resetAllOverrides();
  mmkvEntries.clear();
});

describe("featureFlagStore", () => {
  it("should have no overrides when nothing is stored", async () => {
    const fresh = await loadStore();

    const overrides = fresh.featureFlagStore.overrides();

    expect(overrides).toEqual({});
  });

  it("should set and then reset one override", () => {
    featureFlagStore.setOverride("designOverlay", true);
    const afterSet = featureFlagStore.overrides().designOverlay;
    featureFlagStore.resetOverride("designOverlay");
    const afterReset = featureFlagStore.overrides().designOverlay;

    expect(afterSet).toBe(true);
    expect(afterReset).toBeUndefined();
  });

  it("should clear every override", () => {
    featureFlagStore.setOverride("designOverlay", false);

    featureFlagStore.resetAllOverrides();

    expect(featureFlagStore.overrides()).toEqual({});
  });

  it("should stop notifying a subscriber after it unsubscribes", () => {
    const listener = vi.fn<() => void>();
    const unsubscribe = featureFlagStore.subscribeToOverrides(listener);

    featureFlagStore.setOverride("designOverlay", true);
    unsubscribe();
    featureFlagStore.setOverride("designOverlay", false);

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("should persist an override across a reload", async () => {
    featureFlagStore.setOverride("designOverlay", true);

    const fresh = await loadStore();

    expect(fresh.featureFlagStore.overrides()).toEqual({
      designOverlay: true,
    });
  });

  it("should drop a stored override for a flag that no longer exists", async () => {
    storeRaw({ designOverlay: true, retired: true });

    const fresh = await loadStore();

    expect(fresh.featureFlagStore.overrides()).toEqual({
      designOverlay: true,
    });
  });

  it("should read a malformed stored value as no overrides", async () => {
    storeRaw({ designOverlay: "yes" });

    const fresh = await loadStore();

    expect(fresh.featureFlagStore.overrides()).toEqual({});
  });

  it.prop([fc.constantFrom(...featureFlagIds), fc.boolean()])(
    "should always read back the override that was last set",
    (id, enabled) => {
      featureFlagStore.setOverride(id, !enabled);

      featureFlagStore.setOverride(id, enabled);

      expect(featureFlagStore.overrides()[id]).toBe(enabled);
    }
  );
});

const loadStore = async () => {
  vi.resetModules();

  return await import("@/lib/feature-flags/feature-flag-store");
};

const storeRaw = (overrides: Record<string, boolean | string>) => {
  mmkvEntries.set(featureFlagStoreName, JSON.stringify(overrides));
};
