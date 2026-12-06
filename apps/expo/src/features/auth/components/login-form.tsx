import { Button, Checkbox, Column, TextInput } from "@expo/ui";
import { effectTsResolver } from "@hookform/resolvers/effect-ts";
import { authLoginRequestSchema } from "@workspace/core/auth/schemas";
import { useState } from "react";
import type { Control, RegisterOptions } from "react-hook-form";
import { Controller, useForm } from "react-hook-form";

import { AppText } from "@/components/app-text";
import { useAuthLogin } from "@/features/auth/hooks/use-auth-login";
import { useAppTheme } from "@/hooks/use-app-theme";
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

interface LoginFormValues {
  password: string;
  username: string;
}

const LoginTextField = ({
  control,
  name,
  label,
  placeholder,
  secureTextEntry = false,
  rules,
}: {
  control: Control<LoginFormValues>;
  name: keyof LoginFormValues;
  label: string;
  placeholder: string;
  secureTextEntry?: boolean;
  rules?: RegisterOptions<LoginFormValues>;
}) => {
  const { colors } = useAppTheme();

  return (
    <Controller
      name={name}
      control={control}
      {...(rules && { rules })}
      render={({
        field: { onChange, onBlur, value },
        fieldState: { error },
      }) => (
        <Column spacing={6} style={{ width: "100%" }}>
          <AppText>{label}</AppText>
          <TextInput
            testID={`login-form-${name}-input`}
            accessibilityLabel={label}
            defaultValue={value}
            placeholder={placeholder}
            placeholderTextColor={colors.mutedText}
            secureTextEntry={secureTextEntry}
            autoCapitalize="none"
            autoCorrect={false}
            onBlur={onBlur}
            onChangeText={onChange}
            textStyle={{ color: colors.text, fontSize: 16 }}
            style={{
              borderColor: colors.border,
              borderRadius: 10,
              borderWidth: 1,
              paddingHorizontal: 12,
              paddingVertical: 10,
              width: "100%",
            }}
          />
          {error?.message !== undefined && error.message !== "" ? (
            <AppText
              testID={`login-form-${name}-error`}
              variant="caption"
              tone="danger"
            >
              {error.message}
            </AppText>
          ) : null}
        </Column>
      )}
    />
  );
};

export const LoginForm = () => {
  const { t } = useTranslation();

  const form = useForm({
    defaultValues: {
      password: "",
      username: "",
    },
    mode: "onChange",
    resolver: effectTsResolver(authLoginRequestSchema),
  });

  const loginMutation = useAuthLogin();

  return (
    <Column spacing={12} style={{ width: "100%" }}>
      <LoginTextField
        control={form.control}
        label={t("username")}
        name="username"
        placeholder={t("usernamePlaceholder")}
      />

      <LoginTextField
        control={form.control}
        label={t("password")}
        name="password"
        placeholder={t("passwordPlaceholder")}
        rules={{
          minLength: 6,
          required: true,
        }}
        secureTextEntry
      />

      <RememberMeCheckbox />

      <Button
        testID="login-form-submit"
        label={loginMutation.isPending ? t("loginLoading") : t("login")}
        disabled={loginMutation.isPending || !form.formState.isValid}
        onPress={() => {
          void form.handleSubmit((values) => {
            loginMutation.mutate(values);
          })();
        }}
      />
    </Column>
  );
};
