import { describe, expect, it } from "vitest";

import { mapleSessionAttributes } from "./maple-session";

const storageWith = (value: string | null) => ({
  getItem: (key: string) => (key === "maple.session" ? value : null),
});

describe("mapleSessionAttributes", () => {
  it("should give the id of the stored Maple session as session.id", () => {
    const read = mapleSessionAttributes(
      storageWith(JSON.stringify({ id: "maple-1", startedAt: 1 }))
    );

    expect(read()).toEqual({ "session.id": "maple-1" });
  });

  it.each([null, "not json", JSON.stringify({ id: "" }), "{}"])(
    "should give no session.id when the stored value is %j",
    (value) => {
      expect(mapleSessionAttributes(storageWith(value))()).toEqual({});
    }
  );

  it("should give no session.id when the storage throws", () => {
    const read = mapleSessionAttributes({
      getItem: () => {
        throw new Error("blocked");
      },
    });

    expect(read()).toEqual({});
  });
});
