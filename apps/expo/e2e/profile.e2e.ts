import { test } from "@e2e-dev/mobile";
import type { Screen } from "e2e";
import { expect } from "e2e";

import { loginAsDemoUser } from "./support/login.ts";

const dismissSheet = async (screen: Screen) => {
  await screen.swipe({
    from: { x: "50%", y: "40%" },
    to: { x: "50%", y: "90%" },
  });
};

test("profile", async ({ app, device, platform, screen }) => {
  await loginAsDemoUser(app, device, platform, screen);

  await screen.getByTestId("profile-tab-icon").tap();
  await expect(screen.getByTestId("profile-image")).toBeVisible({
    timeout: 15_000,
  });
  await expect(screen.getByText("emilys")).toBeVisible();
  await expect(screen.getByText("emily.johnson@x.dummyjson.com")).toBeVisible();
  await expect(screen.getByText("Edit Profile")).toBeVisible();

  await expect(screen.getByText("Theme")).toBeVisible();
  await screen.getByText("Theme").tap();
  await expect(screen.getByText("Light")).toBeVisible();
  await expect(screen.getByText("Dark")).toBeVisible();
  await expect(screen.getByText("System")).toBeVisible();
  await expect(
    screen.getByTestId("profile-theme-system-checked")
  ).toBeVisible();
  await screen.getByText("Light").tap();
  await expect(screen.getByTestId("profile-theme-light-checked")).toBeVisible();
  await screen.getByText("Dark").tap();
  await expect(screen.getByTestId("profile-theme-dark-checked")).toBeVisible();
  await screen.getByText("System").tap();
  await expect(
    screen.getByTestId("profile-theme-system-checked")
  ).toBeVisible();
  await dismissSheet(screen);

  await expect(screen.getByText("Language")).toBeVisible();
  await screen.getByText("Language").tap();
  await expect(screen.getByText("English")).toBeVisible();
  await expect(screen.getByText("Indonesia")).toBeVisible();
  await expect(
    screen.getByTestId("profile-language-english-checked")
  ).toBeVisible();
  await screen.getByText("Indonesia").tap();
  await expect(
    screen.getByTestId("profile-language-indonesia-checked")
  ).toBeVisible();
  await dismissSheet(screen);
  await expect(screen.getByText("Tema")).toBeVisible();
  await expect(screen.getByText("Bahasa")).toBeVisible();
  await expect(screen.getByText("Keluar")).toBeVisible();
  await screen.getByText("Bahasa").tap();
  await screen.getByText("English").tap();
  await dismissSheet(screen);

  await expect(screen.getByText("Logout")).toBeVisible();
  await screen.getByText("Logout").tap();
  await expect(screen.getByText("Username").first()).toBeVisible();
  await expect(screen.getByText("Password").first()).toBeVisible();
});
