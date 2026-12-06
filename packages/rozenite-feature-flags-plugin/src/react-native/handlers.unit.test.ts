import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";

import type { FeatureFlagDescriptor } from "../shared/flags.ts";
import { createFeatureFlagsHandlers } from "./handlers.ts";
import type { FeatureFlagsSource } from "./handlers.ts";

type FlagId = "designOverlay" | "newCheckout" | "betaSearch";

const flags: readonly FeatureFlagDescriptor<FlagId>[] = [
  {
    id: "designOverlay",
    label: "Design overlay",
    section: "Rozenite",
    defaultEnabled: true,
    owner: "rifandani",
    removeBy: "2027-06-30",
  },
  {
    id: "newCheckout",
    label: "New checkout",
    section: "Checkout",
    defaultEnabled: false,
    owner: "rifandani",
    removeBy: "2027-03-31",
  },
  {
    id: "betaSearch",
    label: "Beta search",
    section: "Checkout",
    defaultEnabled: false,
    owner: "rifandani",
    removeBy: "2027-03-31",
  },
];

const flagIds = flags.map((flag) => flag.id);

describe("createFeatureFlagsHandlers", () => {
  it("should list every flag with its default when no override exists", () => {
    const handlers = createFeatureFlagsHandlers(createMemorySource());

    const result = handlers.listFlags(undefined);

    expect(result.overrideCount).toBe(0);
    expect(
      result.flags.map(({ id, override, enabled }) => ({
        id,
        override,
        enabled,
      }))
    ).toEqual([
      { id: "designOverlay", override: null, enabled: true },
      { id: "newCheckout", override: null, enabled: false },
      { id: "betaSearch", override: null, enabled: false },
    ]);
  });

  it("should list only the flags of the requested section", () => {
    const handlers = createFeatureFlagsHandlers(createMemorySource());

    const result = handlers.listFlags({ section: "Checkout" });

    expect(result.flags.map((flag) => flag.id)).toEqual([
      "newCheckout",
      "betaSearch",
    ]);
  });

  it("should turn a flag on with an override and report the new row", () => {
    const source = createMemorySource();
    const handlers = createFeatureFlagsHandlers(source);

    const result = handlers.setOverride({ id: "newCheckout", enabled: true });

    expect(result.flag).toMatchObject({ override: true, enabled: true });
    expect(handlers.countOverrides()).toBe(1);
  });

  it("should clear one override and report that it cleared it", () => {
    const source = createMemorySource({ newCheckout: true });
    const handlers = createFeatureFlagsHandlers(source);

    const result = handlers.resetOverride({ id: "newCheckout" });

    expect(result.cleared).toBe(1);
    expect(result.flag).toMatchObject({ override: null, enabled: false });
  });

  it("should report zero cleared when the flag had no override", () => {
    const handlers = createFeatureFlagsHandlers(createMemorySource());

    const result = handlers.resetOverride({ id: "betaSearch" });

    expect(result.cleared).toBe(0);
  });

  it("should clear all overrides and report how many it cleared", () => {
    const source = createMemorySource({
      designOverlay: false,
      newCheckout: true,
    });

    const handlers = createFeatureFlagsHandlers(source);

    const result = handlers.resetAllOverrides();

    expect(result.cleared).toBe(2);
    expect(handlers.countOverrides()).toBe(0);
  });

  it("should reject an id that the registry does not define and name the known ids", () => {
    const handlers = createFeatureFlagsHandlers(createMemorySource());

    expect(() => handlers.getFlag({ id: "darkMode" })).toThrow(
      /"darkMode" has no definition.*"designOverlay", "newCheckout", "betaSearch"/u
    );
  });

  test.prop([fc.constantFrom(...flagIds), fc.boolean()])(
    "should always make the flag state equal the override that it sets",
    (id, enabled) => {
      const handlers = createFeatureFlagsHandlers(createMemorySource());

      const result = handlers.setOverride({ id, enabled });

      expect(result.flag.enabled).toBe(enabled);
      expect(handlers.getFlag({ id }).flag.override).toBe(enabled);
    }
  );

  test.prop([fc.dictionary(fc.constantFrom(...flagIds), fc.boolean())])(
    "should always count each override once and clear all of them",
    (overrides) => {
      const handlers = createFeatureFlagsHandlers(
        createMemorySource(overrides)
      );

      const before = handlers.countOverrides();
      const result = handlers.resetAllOverrides();

      expect(before).toBe(Object.keys(overrides).length);
      expect(result.cleared).toBe(before);
      expect(
        handlers.getSnapshot().flags.every((flag) => flag.override === null)
      ).toBe(true);
    }
  );
});

const createMemorySource = (
  initial: Partial<Record<FlagId, boolean>> = {}
): FeatureFlagsSource<FlagId> => {
  let overrides: Partial<Record<FlagId, boolean>> = { ...initial };
  const listeners = new Set<() => void>();

  const write = (next: Partial<Record<FlagId, boolean>>) => {
    overrides = next;

    for (const listener of listeners) {
      listener();
    }
  };

  return {
    storeName: "app-feature-flags.v1",
    flags,
    overrides: () => overrides,
    isEnabled: (id) =>
      overrides[id] ??
      flags.find((flag) => flag.id === id)?.defaultEnabled ??
      false,
    setOverride: (id, enabled) => {
      write({ ...overrides, [id]: enabled });
    },
    resetOverride: (id) => {
      const { [id]: _cleared, ...rest } = overrides;
      write(rest);
    },
    resetAllOverrides: () => {
      write({});
    },
    subscribeToOverrides: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
};
