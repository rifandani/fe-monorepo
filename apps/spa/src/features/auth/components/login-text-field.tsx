import type { ReactNode } from "react";

import { FieldError, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { TextField } from "@/components/ui/text-field";

interface LoginFieldApi {
  state: {
    value: string;
    meta: {
      isTouched: boolean;
      isValid: boolean;
      errorMap: { onChange?: { message?: string }[] | null | undefined };
    };
  };
  handleChange: (value: string) => void;
}

const ErrorLineReservedWhenValid = ({ children }: { children: ReactNode }) => (
  <div className="mt-2 min-h-6">{children}</div>
);

export const LoginTextField = ({
  field,
  label,
  autoComplete,
  type = "text",
  className,
}: {
  field: LoginFieldApi;
  label: string;
  autoComplete: "current-password" | "username";
  type?: "password" | "text";
  className: string;
}) => {
  const showError = field.state.meta.isTouched && !field.state.meta.isValid;

  return (
    <TextField
      className={className}
      validationBehavior="aria"
      type={type}
      autoComplete={autoComplete}
      isRequired
      value={field.state.value}
      onChange={field.handleChange}
      isInvalid={showError}
    >
      <Label>{label}</Label>
      <Input type={type} />
      <ErrorLineReservedWhenValid>
        <FieldError>
          {showError ? field.state.meta.errorMap.onChange?.[0]?.message : null}
        </FieldError>
      </ErrorLineReservedWhenValid>
    </TextField>
  );
};
