import { ThemeProvider } from "expo-router/react-navigation";
import type { Theme } from "expo-router/react-navigation";
import { StatusBar } from "expo-status-bar";
import type { PropsWithChildren } from "react";
import { Platform } from "react-native";

import { useAppTheme } from "@/hooks/use-app-theme";
import type { Palette } from "@/shared/constants/theme";
import type { ColorScheme } from "@/utils/theme";

const NAV_FONTS = Platform.select({
  default: {
    bold: {
      fontFamily: "sans-serif",
      fontWeight: "600",
    },
    heavy: {
      fontFamily: "sans-serif",
      fontWeight: "700",
    },
    medium: {
      fontFamily: "sans-serif-medium",
      fontWeight: "normal",
    },
    regular: {
      fontFamily: "sans-serif",
      fontWeight: "normal",
    },
  },
  ios: {
    bold: {
      fontFamily: "System",
      fontWeight: "600",
    },
    heavy: {
      fontFamily: "System",
      fontWeight: "700",
    },
    medium: {
      fontFamily: "System",
      fontWeight: "500",
    },
    regular: {
      fontFamily: "System",
      fontWeight: "400",
    },
  },
}) satisfies Theme["fonts"];

const buildNavigationTheme = (colors: Palette, scheme: ColorScheme): Theme => ({
  colors: {
    background: colors.background,
    border: colors.border,
    card: colors.background,
    notification: colors.danger,
    primary: colors.primary,
    text: colors.text,
  },
  dark: scheme === "dark",
  fonts: NAV_FONTS,
});

export const AppThemeProvider = ({ children }: PropsWithChildren) => {
  const { scheme, colors } = useAppTheme();

  return (
    <ThemeProvider value={buildNavigationTheme(colors, scheme)}>
      <StatusBar animated style={scheme === "dark" ? "light" : "dark"} />
      {children}
    </ThemeProvider>
  );
};
