import { Text } from "@expo/ui";
import type { TextProps, UniversalTextStyle } from "@expo/ui";

import { useAppTheme } from "@/hooks/use-app-theme";

const VARIANTS = {
  body: { fontSize: 16 },
  caption: { fontSize: 13 },
  heading: { fontSize: 20, fontWeight: "600" },
  title: { fontSize: 28, fontWeight: "700" },
} as const satisfies Record<string, UniversalTextStyle>;

type AppTextTone = "default" | "muted" | "danger";

interface AppTextProps extends Omit<TextProps, "textStyle"> {
  variant?: keyof typeof VARIANTS;
  tone?: AppTextTone;
  align?: NonNullable<UniversalTextStyle["textAlign"]>;
}

export const AppText = ({
  variant = "body",
  tone = "default",
  align,
  ...rest
}: AppTextProps) => {
  const { colors } = useAppTheme();

  const toneColors = {
    danger: colors.danger,
    default: colors.text,
    muted: colors.mutedText,
  } satisfies Record<AppTextTone, string>;

  return (
    <Text
      {...rest}
      textStyle={{
        ...VARIANTS[variant],
        color: toneColors[tone],
        ...(align !== undefined && { textAlign: align }),
      }}
    />
  );
};
