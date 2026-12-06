import { Column } from "@expo/ui";
import { Link } from "expo-router";
import { Text, View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";

import { AppHost } from "@/components/app-host";
import { AppText } from "@/components/app-text";
import { LoginForm } from "@/features/auth/components/login-form";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/providers/i18n/context";

export { BaseErrorBoundary as ErrorBoundary } from "@/components/base-error-boundary";

const LoginScreen = () => {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <View
        style={{
          flex: 1,
          gap: 16,
          justifyContent: "center",
          paddingHorizontal: 16,
        }}
      >
        <AppHost matchContents={{ vertical: true }} style={{ width: "100%" }}>
          <Column spacing={16} style={{ width: "100%" }}>
            <AppText testID="login-welcome-title" variant="title">
              {t("welcome")}
            </AppText>
            <LoginForm />
          </Column>
        </AppHost>

        <Text
          testID="login-register-text"
          style={{ color: colors.text, fontSize: 15, textAlign: "center" }}
        >
          {t("noAccount")}{" "}
          <Link
            testID="login-register-text-link"
            href="/register"
            style={{ color: colors.primary, textDecorationLine: "underline" }}
          >
            {t("registerHere")}
          </Link>
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
};

export default LoginScreen;
