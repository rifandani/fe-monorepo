import { fc, test } from "@fast-check/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { makeToastStore } from "./toast";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("makeToastStore", () => {
  it("should show a toast with the default preset and no message", () => {
    const store = makeToastStore();

    store.show("Saved");

    expect(store.getSnapshot()).toEqual([
      expect.objectContaining({
        message: undefined,
        preset: "default",
        title: "Saved",
      }),
    ]);
  });

  it("should keep the message and the preset of a toast", () => {
    const store = makeToastStore();

    store.show("Login failed", {
      message: "Invalid credentials",
      preset: "error",
    });

    expect(store.getSnapshot()).toEqual([
      expect.objectContaining({
        message: "Invalid credentials",
        preset: "error",
      }),
    ]);
  });

  it("should close a toast when it is dismissed", () => {
    const store = makeToastStore();
    const id = store.show("Saved");

    store.dismiss(id);

    expect(store.getSnapshot()).toEqual([]);
  });

  it("should keep a toast open until its duration ends", () => {
    const store = makeToastStore();
    store.show("Saved", { duration: 1000 });

    vi.advanceTimersByTime(999);

    expect(store.getSnapshot()).toHaveLength(1);
  });

  it("should close a toast by itself when its duration ends", () => {
    const store = makeToastStore();
    store.show("Saved", { duration: 1000 });

    vi.advanceTimersByTime(1000);

    expect(store.getSnapshot()).toEqual([]);
  });

  it("should tell subscribers when the toasts change", () => {
    const store = makeToastStore();
    let notifications = 0;
    store.subscribe(() => {
      notifications += 1;
    });

    store.show("Saved");

    expect(notifications).toBe(1);
  });

  it("should stop telling a subscriber after it unsubscribes", () => {
    const store = makeToastStore();
    let notifications = 0;

    const unsubscribe = store.subscribe(() => {
      notifications += 1;
    });

    unsubscribe();
    store.show("Saved");

    expect(notifications).toBe(0);
  });

  it("should keep the same snapshot when nothing changes", () => {
    const store = makeToastStore();
    store.show("Saved");
    const before = store.getSnapshot();

    store.dismiss(-1);

    expect(store.getSnapshot()).toBe(before);
  });

  test.prop([fc.array(fc.string(), { minLength: 1 })])(
    "should always show only the three newest toasts",
    (titles) => {
      const store = makeToastStore();

      for (const title of titles) {
        store.show(title);
      }

      expect(store.getSnapshot().map((item) => item.title)).toEqual(
        titles.slice(-3)
      );
    }
  );

  test.prop([fc.array(fc.string())])(
    "should always give each toast its own id",
    (titles) => {
      const store = makeToastStore();

      const ids = titles.map((title) => store.show(title));

      expect(new Set(ids).size).toBe(ids.length);
    }
  );
});
