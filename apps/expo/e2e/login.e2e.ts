import { test } from "@e2e-dev/mobile";

import { runLoginFlow } from "./support/login.ts";

test("login", async ({ app, device, platform, screen }) => {
  await runLoginFlow(app, device, platform, screen);
});
