import { endSession } from "@workspace/core/session/session";
import { Schema } from "effect";
import { http, HttpResponse } from "msw";
import { describe, expect, test } from "vitest";

import { appRuntime } from "@/lib/layers/runtime";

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

const sessionRowSchema = Schema.Struct({
  session_id: Schema.String,
  user_id: Schema.String,
  status: Schema.String,
});

const captureSessionRows = () => {
  const rows: (typeof sessionRowSchema.Type)[] = [];

  worker.use(
    http.post("/v1/sessionReplays/meta", async ({ request }) => {
      rows.push(
        Schema.decodeUnknownSync(sessionRowSchema)(await request.json())
      );

      return new HttpResponse(null, { status: 200 });
    })
  );

  return rows;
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

  test("End Session closes the Maple session with its person, and starts a new one with no person", async () => {
    const rows = captureSessionRows();
    const started = () => rows.filter(({ status }) => status === "active");
    const closed = () => rows.filter(({ status }) => status === "ended");

    await renderRoute("/", { session: emilySession });
    await appRuntime.runPromise(endSession);

    await expect.poll(() => started().at(-1)?.user_id).toBe("");
    expect(closed().map(({ user_id }) => user_id)).toEqual(["1"]);
    expect(started().at(-1)?.session_id).not.toBe(closed()[0]?.session_id);
  });
});
