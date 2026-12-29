import { describe, expect, it } from "vitest";

import { packageManifests } from "./package-manifests.ts";

describe(packageManifests, () => {
  it("should find the manifests and lockfiles in each folder", () => {
    const manifests = [
      "repos/lib/package.json",
      "repos/lib/pnpm-lock.yaml",
      "repos/lib/packages/a/package.json",
      "repos/lib/packages/a/yarn.lock",
    ];

    const result = packageManifests([...manifests, "repos/lib/src/index.ts"]);

    expect(result).toStrictEqual(manifests);
  });

  it("should not find a file that only has a similar name", () => {
    const result = packageManifests([
      "repos/lib/package.json.ts",
      "repos/lib/my-package.json",
      "repos/lib/package.json/readme.md",
      "repos/lib/tsconfig.json",
    ]);

    expect(result).toStrictEqual([]);
  });
});
