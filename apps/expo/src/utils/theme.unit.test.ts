import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";

import { resolveColorScheme, toColorSchemeOverride } from "./theme";

const explicitThemeArb = fc.constantFrom("light" as const, "dark" as const);
const systemSchemeArb = fc.option(fc.string(), { nil: undefined });

describe("resolveColorScheme", () => {
  it("should follow a dark device when the theme is system", () => {
    const scheme = resolveColorScheme("system", "dark");

    expect(scheme).toBe("dark");
  });

  it("should follow a light device when the theme is system", () => {
    const scheme = resolveColorScheme("system", "light");

    expect(scheme).toBe("light");
  });

  it("should fall back to light when the device reports no scheme", () => {
    const schemes = [
      resolveColorScheme("system", null),
      resolveColorScheme("system", undefined),
    ];

    expect(schemes).toEqual(["light", "light"]);
  });

  test.prop([explicitThemeArb, systemSchemeArb])(
    "should always keep a picked theme whatever the device reports",
    (theme, systemScheme) => {
      const scheme = resolveColorScheme(theme, systemScheme);

      expect(scheme).toBe(theme);
    }
  );

  test.prop([fc.string().map((value) => (value === "dark" ? "" : value))])(
    "should never resolve system to dark unless the device is dark",
    (systemScheme) => {
      const scheme = resolveColorScheme("system", systemScheme);

      expect(scheme).toBe("light");
    }
  );
});

describe("toColorSchemeOverride", () => {
  it("should remove the override when the theme is system", () => {
    const override = toColorSchemeOverride("system");

    expect(override).toBe("auto");
  });

  it("should force the picked theme", () => {
    const overrides = [
      toColorSchemeOverride("light"),
      toColorSchemeOverride("dark"),
    ];

    expect(overrides).toEqual(["light", "dark"]);
  });
});
