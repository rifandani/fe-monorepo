import { useAtom } from "@effect/atom-react";
import { Icon, ListItem } from "@expo/ui";

import { BaseSheet } from "@/components/sheet/base-sheet";
import { useAppTheme } from "@/hooks/use-app-theme";
import { persistence } from "@/lib/layers/persistence";
import { useTranslation } from "@/providers/i18n/context";
import { ICONS } from "@/shared/constants/icons";

const THEME_OPTIONS = [
  { icon: ICONS.light, value: "light" },
  { icon: ICONS.dark, value: "dark" },
  { icon: ICONS.system, value: "system" },
] as const;

interface ProfileThemeChangerProps {
  isPresented: boolean;
  onDismiss: () => void;
}

export const ProfileThemeChanger = ({
  isPresented,
  onDismiss,
}: ProfileThemeChangerProps) => {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const [theme, setTheme] = useAtom(persistence.themeAtom);

  return (
    <BaseSheet isPresented={isPresented} onDismiss={onDismiss}>
      {THEME_OPTIONS.map((option) => (
        <ListItem
          key={`${option.value}-${String(theme === option.value)}`}
          testID={`profile-theme-${option.value}`}
          leading={<Icon name={option.icon} size={20} color={colors.text} />}
          trailing={
            theme === option.value ? (
              <Icon
                testID={`profile-theme-${option.value}-checked`}
                name={ICONS.check}
                size={20}
                color={colors.primary}
              />
            ) : null
          }
          onPress={() => {
            setTheme(option.value);
          }}
        >
          {t(option.value)}
        </ListItem>
      ))}
    </BaseSheet>
  );
};
