import type { Device } from "@e2e-dev/mobile";
import type { App, Screen } from "e2e";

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

export const loginAsDemoUser = async (
  app: App,
  device: Device,
  platform: string,
  screen: Screen
) => {
  await openFreshApp(app, device, platform);

  await screen.getByTestId("login-form-username-input").fill("emilys");
  await screen.getByTestId("login-form-password-input").fill("emilyspass");
  await screen.getByTestId("login-form-submit").tap();
};
