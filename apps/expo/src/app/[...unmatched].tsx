import { useAtomValue } from "@effect/atom-react";
import { Button, Column, Spacer } from "@expo/ui";
import { router, Stack } from "expo-router";

import { AppHost } from "@/components/app-host";
import { AppText } from "@/components/app-text";
import { persistence } from "@/lib/layers/persistence";
import { useTranslation } from "@/providers/i18n/context";

const Unmatched = () => {
  const { t } = useTranslation();
  const user = useAtomValue(persistence.sessionAtom);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <AppHost style={{ flex: 1 }}>
        <Column
          alignment="center"
          spacing={12}
          style={{ height: "100%", padding: 16, width: "100%" }}
        >
          <Spacer flexible />
          <AppText variant="title" align="center">
            {t("notFound")}
          </AppText>
          <Button
            label={t("backTo", { target: user ? "home" : "login" })}
            onPress={() => {
              router.replace(user ? "/" : "/login");
            }}
          />
          <Spacer flexible />
        </Column>
      </AppHost>
    </>
  );
};

export default Unmatched;
