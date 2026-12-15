import { Column, TextInput } from "@expo/ui";

import { AppText } from "@/components/app-text";
import { useAppTheme } from "@/hooks/use-app-theme";

interface LoginFieldApi {
  name: string;
  state: {
    value: string;
    meta: {
      isTouched: boolean;
      errorMap: { onChange?: { message?: string }[] | null | undefined };
    };
  };
  handleBlur: () => void;
  handleChange: (value: string) => void;
}

const errorOfTouchedField = (meta: LoginFieldApi["state"]["meta"]) =>
  meta.isTouched ? meta.errorMap.onChange?.[0]?.message : undefined;

const LoginFieldError = ({ field }: { field: LoginFieldApi }) => {
  const message = errorOfTouchedField(field.state.meta);

  return message === undefined || message === "" ? null : (
    <AppText
      testID={`login-form-${field.name}-error`}
      variant="caption"
      tone="danger"
    >
      {message}
    </AppText>
  );
};

export const LoginTextField = ({
  field,
  label,
  placeholder,
  autoComplete,
  secureTextEntry = false,
}: {
  field: LoginFieldApi;
  label: string;
  placeholder: string;
  autoComplete: "current-password" | "username";
  secureTextEntry?: boolean;
}) => {
  const { colors } = useAppTheme();

  return (
    <Column spacing={6} style={{ width: "100%" }}>
      <AppText>{label}</AppText>
      <TextInput
        testID={`login-form-${field.name}-input`}
        accessibilityLabel={label}
        defaultValue={field.state.value}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedText}
        secureTextEntry={secureTextEntry}
        autoComplete={autoComplete}
        autoCapitalize="none"
        autoCorrect={false}
        onBlur={field.handleBlur}
        onChangeText={field.handleChange}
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
      <LoginFieldError field={field} />
    </Column>
  );
};
