import { describe, expect, it, vi } from "vitest";

import { mapleSessionAttributes, renewMapleSession } from "./maple-session";

const storageWith = (value: string | null) => () => ({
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

  it("should give no session.id when the browser blocks the storage", () => {
    const read = mapleSessionAttributes(() => {
      throw new Error("blocked");
    });

    expect(read()).toEqual({});
  });
});

const renewing = (value: string | null) => {
  const stored = new Map(value === null ? [] : [["maple.session", value]]);
  const signalInput = vi.fn<() => void>();

  renewMapleSession({
    storage: () => ({
      getItem: (key) => stored.get(key) ?? null,
      setItem: (key, next) => {
        stored.set(key, next);
      },
    }),
    signalInput,
  });

  return { signalInput, stored: stored.get("maple.session") };
};

describe("renewMapleSession", () => {
  it("should expire the stored Maple session, keep its other fields, and then signal input", () => {
    const { signalInput, stored } = renewing(
      JSON.stringify({ id: "maple-1", lastActivityAt: 5, chunkSeq: 3 })
    );

    expect(stored).toBe(
      JSON.stringify({ id: "maple-1", lastActivityAt: 0, chunkSeq: 3 })
    );
    expect(signalInput).toHaveBeenCalledOnce();
  });

  it.each([null, "not json"])(
    "should change nothing when the stored value is %j",
    (value) => {
      const { signalInput, stored } = renewing(value);

      expect(stored ?? null).toBe(value);
      expect(signalInput).not.toHaveBeenCalled();
    }
  );

  it("should not fail when the browser blocks the storage", () => {
    const signalInput = vi.fn<() => void>();

    renewMapleSession({
      storage: () => {
        throw new Error("blocked");
      },
      signalInput,
    });

    expect(signalInput).not.toHaveBeenCalled();
  });
});
