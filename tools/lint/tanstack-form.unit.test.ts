import { RuleTester } from "oxlint/plugins-dev";

import { submitAwaitsMutation } from "./tanstack-form.ts";

const tester = new RuleTester({
  languageOptions: { parserOptions: { lang: "ts" } },
});

const invalid = (code: string) => ({
  code,
  errors: [{ messageId: "notAwaited" }],
});

const form = (onSubmit: string) => `useForm({ defaultValues, ${onSubmit} });`;

tester.run("tanstack-form/submit-awaits-mutation", submitAwaitsMutation, {
  valid: [
    form(
      "onSubmit: async ({ value }) => { await Promise.allSettled([login.mutateAsync(value)]); }"
    ),
    form(
      "onSubmit: async ({ value }) => { await login.mutateAsync(value).catch(report); }"
    ),
    form("onSubmit: ({ value }) => login.mutateAsync(value)"),
    form("onSubmit: ({ value }) => { return login.mutateAsync(value); }"),
    form("async onSubmit({ value }) { await login.mutateAsync(value); }"),
    form(
      "onSubmit: ({ value }) => upload(value).then((file) => save.mutateAsync(file))"
    ),
    form(
      "onSubmit: async ({ value }) => { const saved = login.mutateAsync(value); await saved; }"
    ),
    form(
      "onSubmit: ({ value }) => upload(value).then(async (file) => { await save.mutateAsync(file); })"
    ),
    form(
      "onSubmit: async ({ value }) => { const send = async () => { await login.mutateAsync(value); }; await send(); }"
    ),
    form("onSubmit: ({ value }) => { search(value); }"),
    form("validators: { onChange: () => { check.mutate(); } }"),
    "const onPress = () => { like.mutate(id); };",
    "createTable({ onSubmit: () => { save.mutate(row); } });",
    "useForm(options);",
    "useForm();",
  ],
  invalid: [
    invalid(form("onSubmit: ({ value }) => { login.mutate(value); }")),
    invalid(form("onSubmit: ({ value }) => login.mutate(value)")),
    invalid(
      form("onSubmit: async ({ value }) => { await login.mutate(value); }")
    ),
    invalid(form("onSubmit({ value }) { login.mutate(value); }")),
    invalid(form("onSubmit: ({ value }) => { login?.mutate(value); }")),
    invalid(
      form("onSubmit: ({ value }) => { if (value) { login.mutate(value); } }")
    ),
    invalid(
      form("onSubmit: ({ value }) => { void login.mutateAsync(value); }")
    ),
    invalid(form("onSubmit: ({ value }) => { login.mutateAsync(value); }")),
    invalid(
      form(
        "onSubmit: ({ value }) => { login.mutateAsync(value).catch(report); }"
      )
    ),
    invalid(
      form(
        "onSubmit: ({ value }) => { upload(value).then((file) => save.mutateAsync(file)); }"
      )
    ),
    invalid(
      form(
        "onSubmit: ({ value }) => { upload(value).then(async (file) => { await save.mutateAsync(file); }); }"
      )
    ),
    invalid(
      form(
        "onSubmit: ({ value }) => { void (async () => { await login.mutateAsync(value); })(); }"
      )
    ),
    invalid(
      form(
        "onSubmit: ({ value }) => { const saved = login.mutateAsync(value); saved.catch(report); }"
      )
    ),
    invalid(
      form(
        "onSubmit: ({ value }) => { const send = async () => { await login.mutateAsync(value); await send(); }; send(); }"
      )
    ),
    invalid(
      `const { mutate } = useLogin(); ${form("onSubmit: ({ value }) => { mutate(value); }")}`
    ),
    invalid(
      `const { mutate: logIn } = useLogin(); ${form("onSubmit: ({ value }) => { logIn(value); }")}`
    ),
    invalid(
      `const onSubmit = ({ value }) => { login.mutate(value); }; ${form("onSubmit")}`
    ),
    invalid("useAppForm({ onSubmit: () => { login.mutate(); } });"),
    invalid("formOptions({ onSubmit: () => { login.mutate(); } });"),
    invalid("new FormApi({ onSubmit: () => { login.mutate(); } });"),
  ],
});
