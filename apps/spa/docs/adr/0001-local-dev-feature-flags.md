# Local DEV Feature Flags via TanStack Devtools

The spa puts developer-only surfaces (for example the Component Catalog) behind local Feature Flags, not remote config. Flags are ON in development and OFF in other modes. Overrides persist in the browser, and a custom TanStack Devtools panel changes them. Production builds never mount Devtools and never accept an ON override, so the gated routes cannot open outside DEV.

## Every flag has an owner and a removal date

A flag is temporary. Without an owner and an end date, old flags stay in the code. Thus each entry in `featureFlagRegistry` (`src/lib/feature-flags/registry.ts`) has two required fields, and the type makes them required:

- `owner`: the GitHub login of the person who removes the flag, without `@`.
- `removeBy`: the last day that the flag can stay, as an ISO date (`YYYY-MM-DD`), read as a UTC day.

`registry.unit.test.ts` fails after the `removeBy` date of a flag. Then the owner removes the flag, or moves `removeBy` to a later date and writes the reason in this ADR.

This is a test, not a lint rule. A lint rule that compares a date with today is not deterministic: the same commit passes on one day and fails on the next. For the same reason, this is the only unit test that reads the real clock. The tests of `findExpiredFeatureFlags` use fixed dates.
