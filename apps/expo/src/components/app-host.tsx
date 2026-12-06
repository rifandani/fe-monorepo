import { Host } from "@expo/ui";
import type { UniversalHostProps } from "@expo/ui";

import { useAppTheme } from "@/hooks/use-app-theme";

type AppHostProps = Omit<UniversalHostProps, "colorScheme" | "seedColor">;

export const AppHost = (props: AppHostProps) => {
  const { scheme, colors } = useAppTheme();

  return <Host colorScheme={scheme} seedColor={colors.primary} {...props} />;
};
