import type { ColorScheme } from "@/utils/theme";
import type { ToastPreset } from "@/utils/toast";

interface ToastTone {
  background: string;
  foreground: string;
}

export interface Palette {
  background: string;
  groupedBackground: string;
  text: string;
  mutedText: string;
  border: string;
  primary: string;
  danger: string;
  toast: Record<ToastPreset, ToastTone>;
}

const WHITE = "#FFFFFF";

export const PALETTES = {
  light: {
    background: WHITE,
    groupedBackground: "#F2F2F7",
    text: "#000000",
    mutedText: "#6C6C70",
    border: "#C6C6C8",
    primary: "#007AFF",
    danger: "#FF3B30",
    toast: {
      default: { background: "#1C1C1E", foreground: WHITE },
      error: { background: "#FF3B30", foreground: WHITE },
      info: { background: "#007AFF", foreground: WHITE },
      success: { background: "#248A3D", foreground: WHITE },
      warning: { background: "#C93400", foreground: WHITE },
    },
  },
  dark: {
    background: "#000000",
    groupedBackground: "#000000",
    text: WHITE,
    mutedText: "#AEAEB2",
    border: "#38383A",
    primary: "#0A84FF",
    danger: "#FF453A",
    toast: {
      default: { background: "#F2F2F7", foreground: "#000000" },
      error: { background: "#D70015", foreground: WHITE },
      info: { background: "#0040DD", foreground: WHITE },
      success: { background: "#248A3D", foreground: WHITE },
      warning: { background: "#C93400", foreground: WHITE },
    },
  },
} as const satisfies Record<ColorScheme, Palette>;
