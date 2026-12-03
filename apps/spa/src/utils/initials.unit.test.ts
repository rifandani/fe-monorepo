import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";

import { initialsOf } from "./initials";

describe("initialsOf", () => {
  it("should take the first letters of the first and last name", () => {
    const name = "Aleksandra Wiśniewska-Kowalczyk";

    const initials = initialsOf(name);

    expect(initials).toBe("AW");
  });

  it("should take the first two letters of a single word, such as a username", () => {
    const username = "emilys";

    const initials = initialsOf(username);

    expect(initials).toBe("EM");
  });

  it("should skip a generational suffix", () => {
    const name = "Christopher Alexander Montgomery III";

    const initials = initialsOf(name);

    expect(initials).toBe("CM");
  });

  it("should keep an emoji whole instead of splitting its surrogate pair", () => {
    const name = "🦊 Fox";

    const initials = initialsOf(name);

    expect(initials).toBe("🦊F");
  });

  it("should keep a ZWJ emoji sequence whole", () => {
    const name = "👩🏽‍💻 Priya";

    const initials = initialsOf(name);

    expect(initials).toBe("👩🏽‍💻P");
  });

  it("should return an empty string for a blank name", () => {
    const name = "   ";

    const initials = initialsOf(name);

    expect(initials).toBe("");
  });

  test.prop([fc.string({ unit: "grapheme" })])(
    "should never return a lone surrogate",
    (name) => {
      const loneSurrogate = /\p{Cs}/u;

      const initials = initialsOf(name);

      expect(initials).not.toMatch(loneSurrogate);
    }
  );

  test.prop([fc.string({ unit: "grapheme" })])(
    "should always ignore leading, trailing and repeated spaces",
    (name) => {
      const padded = `  ${name.split(" ").join("   ")} `;

      const initials = initialsOf(padded);

      expect(initials).toBe(initialsOf(name));
    }
  );
});
