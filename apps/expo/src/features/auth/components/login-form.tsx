import { Button, Checkbox, Column } from "@expo/ui";
import { useState } from "react";

import { LoginTextField } from "@/features/auth/components/login-text-field";
import { useLoginForm } from "@/features/auth/hooks/use-login-form";
import { useTranslation } from "@/providers/i18n/context";

const RememberMeCheckbox = () => {
  const { t } = useTranslation();
  const [rememberMe, setRememberMe] = useState(false);

  return (
    <Checkbox
      testID="login-form-remember-me"
      label={t("rememberMe")}
      value={rememberMe}
      onValueChange={setRememberMe}
    />
  );
};

export const LoginForm = () => {
  const { t } = useTranslation();
  const { form, loginMutation } = useLoginForm();

  return (
    <Column spacing={12} style={{ width: "100%" }}>
      <form.Field name="username">
        {(field) => (
          <LoginTextField
            field={field}
            label={t("username")}
            placeholder={t("usernamePlaceholder")}
            autoComplete="username"
          />
        )}
      </form.Field>

      <form.Field name="password">
        {(field) => (
          <LoginTextField
            field={field}
            label={t("password")}
            placeholder={t("passwordPlaceholder")}
            autoComplete="current-password"
            secureTextEntry
          />
        )}
      </form.Field>

      <RememberMeCheckbox />

      <form.Subscribe
        selector={(state) => [state.canSubmit, state.isSubmitting] as const}
      >
        {([canSubmit, isSubmitting]) => (
          <Button
            testID="login-form-submit"
            label={loginMutation.isPending ? t("loginLoading") : t("login")}
            disabled={loginMutation.isPending || !canSubmit || isSubmitting}
            onPress={() => {
              void form.handleSubmit();
            }}
          />
        )}
      </form.Subscribe>
    </Column>
  );
};
