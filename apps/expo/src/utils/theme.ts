import type { Theme } from "@workspace/core/constants/core";
import { Match } from "effect";

export type ColorScheme = "light" | "dark";

export const resolveColorScheme = (
  theme: Theme,
  systemScheme: string | null | undefined
): ColorScheme =>
  Match.value(theme).pipe(
    Match.when("system", (): ColorScheme =>
      systemScheme === "dark" ? "dark" : "light"
    ),
    Match.orElse((picked) => picked)
  );

export const toColorSchemeOverride = (theme: Theme): ColorScheme | "auto" =>
  theme === "system" ? "auto" : theme;
