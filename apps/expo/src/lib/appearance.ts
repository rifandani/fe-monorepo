import { Appearance } from "react-native";

import { persistence } from "@/lib/layers/persistence";
import { toColorSchemeOverride } from "@/utils/theme";

export const syncAppearanceWithTheme = () =>
  persistence.registry.subscribe(
    persistence.themeAtom,
    (theme) => {
      Appearance.setColorScheme(toColorSchemeOverride(theme));
    },
    { immediate: true }
  );
