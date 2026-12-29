import { createFileRoute } from "@tanstack/react-router";
import { Schema } from "effect";

import {
  loginSearchSchema,
  sessionGate,
} from "@/app/providers/router/session-gate";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { LoginTextField } from "@/features/auth/components/login-text-field";
import { useLoginForm } from "@/features/auth/hooks/use-login-form";
import { useSeo } from "@/hooks/use-seo";
import { useTranslation } from "@/providers/i18n/context";

const LoginForm = () => {
  const { t } = useTranslation();
  const { form } = useLoginForm();

  return (
    <form
      className="flex flex-col pt-3 md:pt-8"
      onSubmit={(ev) => {
        ev.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="username">
        {(field) => (
          <LoginTextField
            className="group/username pt-4"
            field={field}
            label={t("username")}
            autoComplete="username"
          />
        )}
      </form.Field>

      <form.Field name="password">
        {(field) => (
          <LoginTextField
            className="group/password pt-4"
            field={field}
            label={t("password")}
            autoComplete="current-password"
            type="password"
          />
        )}
      </form.Field>

      <form.Subscribe
        selector={(state) => [state.canSubmit, state.isSubmitting] as const}
      >
        {([canSubmit, isSubmitting]) => (
          <Button
            type="submit"
            className="mt-4"
            isDisabled={!canSubmit || isSubmitting}
          >
            {t(isSubmitting ? "loginLoading" : "login")}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
};

const LoginRoute = () => {
  useSeo({
    description: "Log in with your username and password.",
    title: "Login",
  });
  const { t } = useTranslation();

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col px-4 pt-[max(--spacing(12),calc(50svh-15.5rem))]">
      <h1 className="text-center text-2xl font-semibold tracking-tight">
        {t("welcome")}
      </h1>

      <LoginForm />

      <p className="py-12 text-center">
        {t("noAccount")}{" "}
        <Link className="text-primary-subtle-foreground underline" href="/">
          {t("registerHere")}
        </Link>
      </p>
    </main>
  );
};

export const Route = createFileRoute("/login")({
  validateSearch: Schema.toStandardSchemaV1(loginSearchSchema),
  beforeLoad: sessionGate.requireNoSession,
  component: LoginRoute,
  codeSplitGroupings: [],
});
