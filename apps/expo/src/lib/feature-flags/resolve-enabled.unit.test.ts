import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";

import { resolveFeatureEnabled } from "@/lib/feature-flags/resolve-enabled";

const overrideArb = fc.option(fc.boolean(), { nil: undefined });

describe("resolveFeatureEnabled", () => {
  it("should return false outside DEV even with an ON override", () => {
    const enabled = resolveFeatureEnabled({
      isDev: false,
      override: true,
      defaultEnabled: true,
    });

    expect(enabled).toBe(false);
  });

  it("should use the default in DEV when there is no override", () => {
    const onByDefault = resolveFeatureEnabled({
      isDev: true,
      override: undefined,
      defaultEnabled: true,
    });

    const offByDefault = resolveFeatureEnabled({
      isDev: true,
      override: undefined,
      defaultEnabled: false,
    });

    expect(onByDefault).toBe(true);
    expect(offByDefault).toBe(false);
  });

  it("should honor an override in DEV", () => {
    const enabled = resolveFeatureEnabled({
      isDev: true,
      override: false,
      defaultEnabled: true,
    });

    expect(enabled).toBe(false);
  });

  test.prop([overrideArb, fc.boolean()])(
    "should never enable a flag outside DEV",
    (override, defaultEnabled) => {
      const enabled = resolveFeatureEnabled({
        isDev: false,
        override,
        defaultEnabled,
      });

      expect(enabled).toBe(false);
    }
  );

  test.prop([fc.boolean(), fc.boolean()])(
    "should always let an override in DEV win over the default",
    (override, defaultEnabled) => {
      const enabled = resolveFeatureEnabled({
        isDev: true,
        override,
        defaultEnabled,
      });

      expect(enabled).toBe(override);
    }
  );
});
