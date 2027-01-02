import { test } from "@e2e-dev/mobile";
import { expect } from "e2e";

import { loginAsDemoUser } from "./support/login.ts";

test("home", async ({ app, device, platform, screen }) => {
  await loginAsDemoUser(app, device, platform, screen);

  await expect(screen.getByText("Expo App")).toBeVisible({ timeout: 15_000 });
  await expect(screen.getByTestId("home-tab-icon")).toBeVisible();
  await screen.getByTestId("profile-tab-icon").tap();
});
