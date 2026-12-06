import { Icon, ListItem } from "@expo/ui";
import { localeNames, locales } from "@workspace/core/i18n/locale";

import { BaseSheet } from "@/components/sheet/base-sheet";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/providers/i18n/context";
import { ICONS } from "@/shared/constants/icons";

interface ProfileLanguageChangerProps {
  isPresented: boolean;
  onDismiss: () => void;
}

export const ProfileLanguageChanger = ({
  isPresented,
  onDismiss,
}: ProfileLanguageChangerProps) => {
  const { locale, setLocale } = useTranslation();
  const { colors } = useAppTheme();

  return (
    <BaseSheet isPresented={isPresented} onDismiss={onDismiss}>
      {locales.map((item) => {
        const name = localeNames[item];
        const isSelected = locale === item;

        return (
          <ListItem
            key={`${item}-${String(isSelected)}`}
            testID={`profile-language-${name.toLowerCase()}`}
            trailing={
              isSelected ? (
                <Icon
                  testID={`profile-language-${name.toLowerCase()}-checked`}
                  name={ICONS.check}
                  size={20}
                  color={colors.primary}
                />
              ) : null
            }
            onPress={() => {
              setLocale(item);
            }}
          >
            {name}
          </ListItem>
        );
      })}
    </BaseSheet>
  );
};
