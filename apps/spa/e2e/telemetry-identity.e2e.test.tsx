import { http, HttpResponse } from "msw";
import { describe, expect, test } from "vitest";

import { emilySession, worker } from "./support/network";
import { renderRoute } from "./support/render-route";
import { flushTelemetry } from "./support/telemetry";

const captureTelemetry = () => {
  const bodies: string[] = [];

  worker.use(
    http.post("/v1/*", async ({ request }) => {
      bodies.push(await request.text());

      return new HttpResponse(null, { status: 200 });
    })
  );

  return () => bodies.join("\n");
};

describe("telemetry identity", () => {
  test("telemetry carries the opaque id of the Session, and never the name, email or username", async () => {
    const sent = captureTelemetry();

    await renderRoute("/", { session: emilySession });

    await expect
      .poll(async () => {
        await flushTelemetry();

        return sent();
      })
      .toMatch(/"user\.id","value":\{"stringValue":"1"\}/u);

    const { email, firstName, lastName, username } = emilySession;

    expect(
      [email, firstName, lastName, username].filter((personal) =>
        sent().includes(personal)
      )
    ).toEqual([]);
  });
});
