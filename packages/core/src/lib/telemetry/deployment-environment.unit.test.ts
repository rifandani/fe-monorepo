import { describe, expect, it } from "vitest";

import { deploymentEnvironmentAttributes } from "./deployment-environment.ts";

describe("deploymentEnvironmentAttributes", () => {
  it.each([
    { development: true, target: undefined, name: "development" },
    { development: true, target: "preview", name: "development" },
    { development: false, target: "preview", name: "preview" },
    { development: false, target: "production", name: "production" },
    { development: false, target: undefined, name: "production" },
    { development: false, target: null, name: "production" },
    { development: false, target: "", name: "production" },
  ])(
    "should name a build with development $development and target $target $name",
    ({ development, target, name }) => {
      expect(deploymentEnvironmentAttributes({ development, target })).toEqual({
        "deployment.environment.name": name,
      });
    }
  );
});
