import { fc, test } from "@fast-check/vitest";
import { userIdSchema } from "@workspace/core/auth/schemas";
import {
  emailStringSchema,
  urlStringSchema,
} from "@workspace/core/http/schemas";
import { describe, expect, it } from "vitest";

import type { GetUserApiResponseSchema } from "@/features/user/schemas";

import { toProfileHeaderView } from "./profile-header";

const ada: GetUserApiResponseSchema = {
  id: userIdSchema.make(1),
  firstName: "Ada",
  lastName: "Lovelace",
  maidenName: "Byron",
  age: 36,
  gender: "female",
  email: emailStringSchema.make("ada@example.com"),
  phone: "+44 20 7946 0000",
  username: "ada",
  password: "analytical-engine",
  birthDate: "1815-12-10",
  image: urlStringSchema.make("https://example.com/ada.png"),
  bloodGroup: "O+",
  height: 165,
  weight: 55,
  eyeColor: "Brown",
};

describe("toProfileHeaderView", () => {
  it("should show the username, email, image and formatted birth date of a user", () => {
    const view = toProfileHeaderView(ada, "en-us");

    expect(view).toEqual({
      username: "ada",
      email: "ada@example.com",
      image: "https://example.com/ada.png",
      birthDate: "December 10th, 1815",
    });
  });

  it("should show an empty header while the user is not loaded", () => {
    const view = toProfileHeaderView(undefined, "en-us");

    expect(view).toEqual({
      username: "",
      email: "",
      image: null,
      birthDate: null,
    });
  });

  it("should hide the birth date when the user has none", () => {
    const view = toProfileHeaderView({ ...ada, birthDate: "" }, "en-us");

    expect(view.birthDate).toBeNull();
  });

  test.prop([fc.string(), fc.constantFrom("en-us" as const, "id-id" as const)])(
    "should always keep the username of a loaded user",
    (username, locale) => {
      const view = toProfileHeaderView({ ...ada, username }, locale);

      expect(view.username).toBe(username);
    }
  );
});
