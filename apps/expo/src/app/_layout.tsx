import { useAtomValue } from "@effect/atom-react";
import { PersistenceProvider } from "@workspace/core/persistence/provider";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { AppState } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { useNavigationTelemetry } from "@/hooks/use-navigation-telemetry";
import { syncAppearanceWithTheme } from "@/lib/appearance";
import { persistence } from "@/lib/layers/persistence";
import { visit } from "@/lib/layers/visit";
import { DevPlugins } from "@/providers/dev-plugins";
import { TranslationProvider, useTranslation } from "@/providers/i18n/context";
import { AppQueryProvider } from "@/providers/query/provider";
import { AppThemeProvider } from "@/providers/theme/provider";
import { AppToastProvider } from "@/providers/toast/provider";
import { deliverTelemetryInBackground } from "@/utils/telemetry-delivery";
import { watchVisitAppState } from "@/utils/visit-activity";

syncAppearanceWithTheme();

deliverTelemetryInBackground();

watchVisitAppState(AppState, visit);

SplashScreen.setOptions({
  duration: 1000,
  fade: true,
});

const App = () => {
  const { t } = useTranslation();
  const user = useAtomValue(persistence.sessionAtom);

  useNavigationTelemetry();

  return (
    <GestureHandlerRootView>
      <Stack>
        <Stack.Protected guard={!!user}>
          <Stack.Screen
            name="(tabs)"
            options={{
              headerShown: false,
            }}
          />
        </Stack.Protected>

        <Stack.Protected guard={!user}>
          <Stack.Screen
            name="login"
            options={{
              headerShown: false,
              title: t("login"),
            }}
          />
        </Stack.Protected>
      </Stack>
    </GestureHandlerRootView>
  );
};

const RootLayout = () => (
  <KeyboardProvider>
    <PersistenceProvider persistence={persistence}>
      <TranslationProvider>
        <AppQueryProvider>
          <AppThemeProvider>
            <AppToastProvider>
              <App />
              {__DEV__ ? <DevPlugins /> : null}
            </AppToastProvider>
          </AppThemeProvider>
        </AppQueryProvider>
      </TranslationProvider>
    </PersistenceProvider>
  </KeyboardProvider>
);

export default RootLayout;
