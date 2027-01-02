import type { Device } from "@e2e-dev/mobile";
import type { App, Screen } from "e2e";
import { expect } from "e2e";

const isDev = process.env.IS_DEV === "true";

const androidDevClientUrl =
  "expoapp-development://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081";

export const openFreshApp = async (
  app: App,
  device: Device,
  platform: string
) => {
  if (platform === "ios") {
    await device.clearKeychain();
  }

  await app.clearState();

  if (isDev && platform === "android") {
    await device.openLink(androidDevClientUrl);
  }
};

const loginWithValidCredentials = async (screen: Screen) => {
  await expect(screen.getByText("Welcome Back")).toBeVisible();
  await expect(screen.getByText("Username").first()).toBeVisible();
  await expect(screen.getByText("Password").first()).toBeVisible();
  await expect(
    screen.getByText("Don't have an account? Register here")
  ).toBeVisible();

  await screen.getByTestId("login-form-username-input").fill("emilys");
  await screen.getByTestId("login-form-password-input").fill("emilyspass");
  await screen.getByText("Remember me").tap();
  await screen.getByText("Login").tap();
};

export const runLoginFlow = async (
  app: App,
  device: Device,
  platform: string,
  screen: Screen
) => {
  await openFreshApp(app, device, platform);

  const username = screen.getByTestId("login-form-username-input");
  const password = screen.getByTestId("login-form-password-input");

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

  await screen.getByText("Remember me").tap();
  await screen.getByText("Login").tap();
  await expect(screen.getByText("Invalid credentials")).toBeVisible({
    timeout: 15_000,
  });

  await username.clear();
  await password.clear();

  await loginWithValidCredentials(screen);
};
