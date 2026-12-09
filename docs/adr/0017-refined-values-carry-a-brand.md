# Refined values carry a brand

A refined schema is a schema with a rule (`.check(...)`). The decoders checked emails, URLs, user ids and redirect paths, but after the decode the type was a plain `string`, so an unchecked string could go where the code expected a checked one. Now a refined schema whose value goes on through the code also carries a brand: `.pipe(Schema.brand("Email"))`. Only a decode or the schema's `make` gives a value of that type, and both run the check. Thus the compiler keeps the proof of the check.

## Decisions

- **Brand each refined schema whose value goes on through the code:** response fields, env values, route search params, and files that a script reads.
- **Do not brand a request schema that callers fill in** (form values, `limit`). The value stops at the server, which checks it again. Exception: a request field that carries a value that the app decoded before (for example a user id) uses the same brand.
- **One concept, one schema.** Name the brand with the domain noun in PascalCase, export the schema and its type, and use the same schema in each place.
- **Make branded values only with a decode or `schema.make`.** A cast (`as Email`) removes the check that the brand proves, and it is a review finding.
- **Tests build valid fixtures with `make`,** so a bad fixture fails at once. Fixtures that must violate the schema ([ADR-0002](./0002-network-boundary-mocking-with-msw.md)) stay raw JSON of type `unknown`.

## Considered Options

- **Runtime checks only** (the old approach) — rejected. Nothing protected the check after the boundary.
- **Hand-written brands and type guards** — rejected. A guard and its type can drift apart. `Schema.brand` puts the check and the type in one declaration.
- **Brand request schemas too** — rejected. Callers would call `make` on form values for no gain.
- **`Schema.Opaque` for each value** — rejected for scalars: a class for each string. We keep it for structs that need a nominal identity, such as `HttpResponseError`.

## Consequences

- A brand is type-only. The JSON on the wire and in storage does not change, so a brand on a stored schema needs no new key version ([ADR-0006](./0006-core-owns-the-effect-seams.md)).
- No lint rule enforces this ADR. A refined schema with no brand, on a value that goes on through the code, is a review finding.
