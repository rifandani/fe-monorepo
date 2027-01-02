import { test } from "@e2e-dev/mobile";
import { expect } from "e2e";

import { openFreshApp } from "./support/login.ts";

test("unmatched", async ({ app, device, platform, screen }) => {
  await openFreshApp(app, device, platform);

  await expect(
    screen.getByText("Don't have an account? Register here")
  ).toBeVisible();
  await screen.getByText("Register here", { exact: false }).tap();
  await expect(screen.getByText("Not Found")).toBeVisible();
  await expect(screen.getByText("Back to login page")).toBeVisible();
  await screen.getByText("Back to login page").tap();
  await expect(screen.getByText("Welcome Back")).toBeVisible();
});
