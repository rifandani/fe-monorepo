import { fc, test } from "@fast-check/vitest";
import { describe, expect } from "vitest";

import {
  routeTemplateOfRouteId,
  routeTemplateOfSegments,
  routeTemplateSchema,
} from "./route-template.ts";

const paramName = fc.stringMatching(/^[a-z][a-zA-Z0-9]{0,8}$/u);
const staticSegment = fc.stringMatching(/^[a-z][a-z0-9-]{0,8}$/u);

describe("routeTemplateOfRouteId", () => {
  test.each([
    ["/", "/"],
    ["__root__", "/"],
    ["/login", "/login"],
    ["/users/$id", "/users/{id}"],
    ["/users/$id/", "/users/{id}"],
    ["/files/$", "/files/{splat}"],
    ["/_auth/dashboard", "/dashboard"],
    ["/(admin)/settings", "/settings"],
    ["/posts/{-$page}", "/posts/{page}"],
    ["/posts/{$slug}.html", "/posts/{slug}"],
  ])("should map the route id %s to %s", (routeId, template) => {
    expect(routeTemplateOfRouteId(routeId)).toBe(template);
  });

  test.prop([
    fc.array(
      fc.oneof(
        staticSegment,
        paramName.map((name) => `$${name}`)
      )
    ),
  ])(
    "should give a template with no param marker, query or hash for any route id",
    (segments) => {
      expect(routeTemplateOfRouteId(`/${segments.join("/")}`)).toMatch(
        /^\/[^$?#[\]]*$/u
      );
    }
  );
});

describe("routeTemplateOfSegments", () => {
  test.each([
    [[], "/"],
    [["index"], "/"],
    [["(tabs)"], "/"],
    [["(tabs)", "profile"], "/profile"],
    [["users", "[id]"], "/users/{id}"],
    [["[...unmatched]"], "/{unmatched}"],
    [["login"], "/login"],
  ])("should map the segments %j to %s", (segments, template) => {
    expect(routeTemplateOfSegments(segments)).toBe(template);
  });

  test.prop([
    fc.array(
      fc.oneof(
        staticSegment,
        paramName.map((name) => `[${name}]`),
        paramName.map((name) => `(${name})`)
      )
    ),
  ])(
    "should give a template with no group, param marker, query or hash for any segments",
    (segments) => {
      expect(routeTemplateOfSegments(segments)).toMatch(/^\/[^$?#[\]()]*$/u);
    }
  );
});

describe("routeTemplateSchema", () => {
  test.each(["/users/1?tab=a", "/users#top", "users", "/users/$id"])(
    "should refuse %s, which is not a Route Template",
    (value) => {
      expect(() => routeTemplateSchema.make(value)).toThrow();
    }
  );
});
