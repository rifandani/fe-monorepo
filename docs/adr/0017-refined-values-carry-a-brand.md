# Refined values carry a brand

> Recorded on 2026-12-08, because the decoders checked emails, URLs, user ids and redirect paths, but the types forgot the check. After a decode, `email` was a plain `string`, and any unchecked `string` could go where the code expected a checked one. Builds on [ADR-0006](./0006-core-owns-the-effect-seams.md) (each domain keeps its schemas in `schemas.ts`).

A refined schema is a schema with a rule (`.check(...)`), for example `Schema.String.check(Schema.isPattern(...))`. When the decoded value of a refined schema goes on through the code, the schema also carries a brand: `.pipe(Schema.brand("Email"))`. Then the type is `string & Brand<"Email">`. Only a decode or the schema's `make` gives a value of that type, and both run the check. Thus the compiler keeps the proof of the check, and a value that skipped the check does not compile.

## Decisions

- **Brand each refined schema whose value goes on through the code.** This includes response fields, env values, route search params, and files that a script reads. The current brands are `Email` and `AbsoluteUrl` (`@workspace/core/http/schemas`), `UserId` (`@workspace/core/auth/schemas`), `AppPath` (the post-login `redirect` in the spa session gate, so that only a decoded path reaches the redirect) and `CalendarDate` (the SCA allowlist).
- **Do not brand a request schema that callers fill in.** Examples: `authLoginRequestSchema` (form values) and `resourceListRequestSchema` (`limit`, `skip`). The value goes to the server and stops there. A brand would only add a `make` at each call. An exception: a request field that carries a value that the app decoded before, such as the expo user `id`, uses the same brand (`UserId`). Then only a real user id can go in the request.
- **One concept, one schema.** Name the brand with the domain noun in PascalCase. Export the schema and its type (`export type UserId = typeof userIdSchema.Type`). Use the same schema in each place where the concept occurs. Do not declare a second `UserId` brand.
- **Make branded values only with a decode or `schema.make`.** Do not use a cast (`as Email`). A cast removes the check that the brand proves.
- **Tests build valid fixtures with `make`.** For example, `email: emailStringSchema.make("ada@example.com")`. A fixture with a bad value then fails at once, not later in the test. Fixtures that must violate the schema (the "schema-violating 200" cases of ADR-0002) stay raw JSON of type `unknown`, so `make` never touches them. Arbitraries come from the branded schema (`Arbitrary.schema(userIdSchema.check(Schema.isInt()))`), or map through `make` (`fc.emailAddress().map((email) => emailStringSchema.make(email))`).

## Considered Options

- **Runtime checks only, no brand** (the old approach). Rejected. The type said `string`, so a value that skipped the decoder had the same type as a checked value. The check was real, but nothing protected it after the boundary.
- **Hand-written brands (`string & { readonly __brand: "Email" }`) and type guards.** Rejected. A type guard and its type can drift apart. `Schema.brand` puts the check and the type in one declaration, and `make`, `Arbitrary.schema` and the decoders all use it.
- **Brand every refined schema, also request schemas.** Rejected. Callers would call `make` on form values and literals with no gain. The server checks the request again.
- **Opaque classes (`Schema.Opaque`) for each value.** Rejected for scalar values. They add a class for each string or number. We keep `Schema.Opaque` with a `unique symbol` brand for structs that need a nominal identity, such as `HttpResponseError`.

## Consequences

- A brand is type-only. The JSON on the wire and in storage does not change. Thus adding a brand to a stored schema does not need a new persistence key version (ADR-0006).
- A branded type is assignable to its base type. Code that reads an `Email` as a `string` (for display, or in a URL) needs no change.
- In a struct, `make` wants branded fields. Thus a fixture of a whole struct (`AuthLoginResponseSchema`) calls `make` for each branded field.
- No lint rule enforces this ADR. A refined schema without a brand, on a value that goes on through the code, is a review finding. A cast to a branded type is also a review finding.
