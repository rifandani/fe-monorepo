import { test } from "@e2e-dev/mobile";
import { expect } from "e2e";

import { openFreshApp } from "./support/login.ts";

test("login", async ({ app, device, platform, screen }) => {
  await openFreshApp(app, device, platform);

  await expect(screen.getByText("Welcome Back")).toBeVisible();
  await expect(screen.getByText("Username").first()).toBeVisible();
  await expect(screen.getByText("Password").first()).toBeVisible();
  await expect(
    screen.getByText("Don't have an account? Register here")
  ).toBeVisible();

  const username = screen.getByTestId("login-form-username-input");
  const password = screen.getByTestId("login-form-password-input");
  const submit = screen.getByTestId("login-form-submit");

  await username.fill("em");
  await expect(
    screen.getByText("username must contain at least 3 characters")
  ).toBeVisible();
  await username.fill("emilys");

  await password.fill("em");
  await expect(
    screen.getByText("password must contain at least 6 characters")
  ).toBeVisible();
  await password.fill("emilyspass_wrong");

  await screen.getByTestId("login-form-remember-me").tap();
  await submit.tap();
  await expect(screen.getByText("Invalid credentials")).toBeVisible({
    timeout: 15_000,
  });

  await password.fill("emilyspass");
  await submit.tap();
  await expect(screen.getByText("Expo App")).toBeVisible({ timeout: 15_000 });
});
