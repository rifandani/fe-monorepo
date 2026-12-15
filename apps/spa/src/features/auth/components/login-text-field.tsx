import type { ReactNode } from "react";

import { FieldError, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { TextField } from "@/components/ui/text-field";

interface LoginFieldApi {
  state: {
    value: string;
    meta: {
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
  id,
  label,
  placeholder,
  autoComplete,
  type = "text",
  className,
}: {
  field: LoginFieldApi;
  id: string;
  label: string;
  placeholder: string;
  autoComplete: "current-password" | "username";
  type?: "password" | "text";
  className: string;
}) => (
  <TextField
    className={className}
    validationBehavior="aria"
    type={type}
    autoComplete={autoComplete}
    isRequired
    value={field.state.value}
    onChange={field.handleChange}
    isInvalid={!field.state.meta.isValid}
  >
    <Label htmlFor={id}>{label}</Label>
    <Input id={id} aria-label={label} placeholder={placeholder} type={type} />
    <ErrorLineReservedWhenValid>
      <FieldError>
        {field.state.meta.errorMap.onChange?.[0]?.message}
      </FieldError>
    </ErrorLineReservedWhenValid>
  </TextField>
);
