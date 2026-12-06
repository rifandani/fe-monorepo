import { Column, Spacer } from "@expo/ui";

import { AppHost } from "@/components/app-host";
import { AppText } from "@/components/app-text";
import { useTranslation } from "@/providers/i18n/context";

export { BaseErrorBoundary as ErrorBoundary } from "@/components/base-error-boundary";

const TabsIndexScreen = () => {
  const { t } = useTranslation();

  return (
    <AppHost style={{ flex: 1 }}>
      <Column style={{ height: "100%", padding: 16, width: "100%" }}>
        <Spacer flexible />
        <AppText variant="heading">{t("appName")}</AppText>
        <Spacer flexible />
      </Column>
    </AppHost>
  );
};

export default TabsIndexScreen;
