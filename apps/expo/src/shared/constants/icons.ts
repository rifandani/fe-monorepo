import { Icon } from "@expo/ui";

export const ICONS = {
  check: Icon.select({
    ios: "checkmark.circle.fill",
    android: import("@expo/material-symbols/check_circle.xml"),
  }),
  chevronRight: Icon.select({
    ios: "chevron.right",
    android: import("@expo/material-symbols/chevron_right.xml"),
  }),
  dark: Icon.select({
    ios: "moon",
    android: import("@expo/material-symbols/dark_mode.xml"),
  }),
  download: Icon.select({
    ios: "arrow.down.circle",
    android: import("@expo/material-symbols/download.xml"),
  }),
  error: Icon.select({
    ios: "exclamationmark.circle",
    android: import("@expo/material-symbols/error.xml"),
  }),
  info: Icon.select({
    ios: "info.circle",
    android: import("@expo/material-symbols/info.xml"),
  }),
  language: Icon.select({
    ios: "globe",
    android: import("@expo/material-symbols/language.xml"),
  }),
  light: Icon.select({
    ios: "sun.max",
    android: import("@expo/material-symbols/light_mode.xml"),
  }),
  logout: Icon.select({
    ios: "rectangle.portrait.and.arrow.right",
    android: import("@expo/material-symbols/logout.xml"),
  }),
  success: Icon.select({
    ios: "checkmark.circle",
    android: import("@expo/material-symbols/check_circle.xml"),
  }),
  system: Icon.select({
    ios: "circle.lefthalf.filled",
    android: import("@expo/material-symbols/brightness_auto.xml"),
  }),
  warning: Icon.select({
    ios: "exclamationmark.triangle",
    android: import("@expo/material-symbols/warning.xml"),
  }),
};
