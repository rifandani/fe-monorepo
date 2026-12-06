import { useAtomValue } from "@effect/atom-react";
import { useColorScheme } from "react-native";

import { persistence } from "@/lib/layers/persistence";
import { PALETTES } from "@/shared/constants/theme";
import { resolveColorScheme } from "@/utils/theme";

export const useAppTheme = () => {
  const theme = useAtomValue(persistence.themeAtom);
  const systemScheme = useColorScheme();
  const scheme = resolveColorScheme(theme, systemScheme);

  return { scheme, colors: PALETTES[scheme] };
};
