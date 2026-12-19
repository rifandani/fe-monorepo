import { Schema } from "effect";

export const routeTemplateSchema = Schema.String.check(
  Schema.isPattern(/^\/[^?#$[\]()]*$/u)
).pipe(Schema.brand("RouteTemplate"));

export type RouteTemplate = typeof routeTemplateSchema.Type;

export const unmatchedRouteTemplate = routeTemplateSchema.make("/{unmatched}");

const toTemplate = (segments: readonly string[]) =>
  routeTemplateSchema.make(`/${segments.join("/")}`);

const isGroup = (segment: string) => /^\(.*\)$/u.test(segment);

const tanstackSegment = (segment: string): readonly string[] => {
  if (
    segment === "" ||
    segment === "__root__" ||
    segment.startsWith("_") ||
    isGroup(segment)
  ) {
    return [];
  }

  if (segment === "$") {
    return ["{splat}"];
  }

  const braced = /\{-?\$(?<name>[^}]+)\}/u.exec(segment)?.groups?.name;

  if (braced !== undefined) {
    return [`{${braced}}`];
  }

  return [segment.startsWith("$") ? `{${segment.slice(1)}}` : segment];
};

export const routeTemplateOfRouteId = (routeId: string): RouteTemplate =>
  toTemplate(routeId.split("/").flatMap(tanstackSegment));

const expoSegment = (segment: string): readonly string[] => {
  if (segment === "index" || isGroup(segment)) {
    return [];
  }

  const param = /^\[(?:\.\.\.)?(?<name>[^\]]+)\]$/u.exec(segment)?.groups?.name;

  return [param === undefined ? segment : `{${param}}`];
};

export const routeTemplateOfSegments = (
  segments: readonly string[]
): RouteTemplate => toTemplate(segments.flatMap(expoSegment));
