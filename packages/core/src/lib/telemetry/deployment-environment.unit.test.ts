import { describe, expect, it } from "vitest";

import { deploymentEnvironmentAttributes } from "./deployment-environment.ts";

describe("deploymentEnvironmentAttributes", () => {
  it("should name a development build for the Maple environment filter", () => {
    expect(deploymentEnvironmentAttributes({ development: true })).toEqual({
      "deployment.environment.name": "development",
    });
  });

  it("should name a production build for the Maple environment filter", () => {
    expect(deploymentEnvironmentAttributes({ development: false })).toEqual({
      "deployment.environment.name": "production",
    });
  });
});
