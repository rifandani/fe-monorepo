import { describe, expect, it } from "vitest";

import { stopReason } from "./stop-checks.ts";

const firstStop = JSON.stringify({ hook_event_name: "Stop" });

const secondStop = JSON.stringify({
  hook_event_name: "Stop",
  stop_hook_active: true,
});

const passes = () => ({ ok: true, output: "1 passed" });

const fails = () => ({ ok: false, output: "FAIL dom.unit.test.ts\n" });

describe(stopReason, () => {
  it("should let the agent stop when the tests pass", () => {
    expect(stopReason(firstStop, () => ["a.ts"], passes)).toBeUndefined();
  });

  it("should give the test output when the tests fail", () => {
    const reason = stopReason(firstStop, () => ["a.ts"], fails);

    expect(reason).toContain("FAIL dom.unit.test.ts");
  });

  it("should give only the last lines of a long output", () => {
    const output = Array.from({ length: 200 }, (_, at) => `line-${at}.`);

    const reason = stopReason(
      firstStop,
      () => ["a.ts"],
      () => ({ ok: false, output: output.join("\n") })
    );

    expect(reason).toContain("line-199.");
    expect(reason).not.toContain("line-100.");
  });

  it("should ask only one time, so an agent cannot loop on a test it cannot correct", () => {
    expect(stopReason(secondStop, () => ["a.ts"], fails)).toBeUndefined();
  });

  it("should run no check when no file changed", () => {
    expect(stopReason(firstStop, () => [], fails)).toBeUndefined();
  });

  it.each([
    [["docs/a.md"], ["check:docs"]],
    [["a.ts"], ["test"]],
    [
      ["a.ts", "docs/a.md"],
      ["check:docs", "test"],
    ],
  ])(
    "should run only the checks that fit the changed files: %j",
    (files, checks) => {
      const ran: string[] = [];

      stopReason(
        firstStop,
        () => files,
        (check) => {
          ran.push(check);

          return passes();
        }
      );

      expect(ran).toStrictEqual(checks);
    }
  );
});
