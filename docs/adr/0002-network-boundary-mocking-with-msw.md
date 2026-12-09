# Network-boundary mocking with MSW

A unit test of code that builds or parses an HTTP request fakes the network with MSW (`setupServer`). It does not replace modules with `vi.mock`. A module mock cannot see the request, so a wrong prefix, a dropped header or a bad path cannot fail the test. With MSW, the real `Http`, the real URL construction and the real Schema decode run.

The evidence: an old `afterResponse` hook set the `Authorization` header after the response came back, so it had no effect. Its module-mock test called the hook by hand and passed. The move to MSW showed that the hook did nothing.

**Network Boundary** and **Module Boundary** are defined in [`docs/GLOSSARY.md`](../GLOSSARY.md). Rule: if the code under test builds or parses an HTTP request, fake at the Network Boundary. If not, fake at the Module Boundary. Do not mix the two in one file.

## Consequences

- The MSW server starts only in the `core` and `expo` projects (`vitest.msw-setup.ts`). A spa test that needs the network adds that file to its `setupFiles`.
- `onUnhandledRequest` is `"error"`, so a request with no handler fails the test.
- Each test file of an endpoint has a case where the server sends status 200 with a body that the schema rejects.
- Route Tests use `msw/browser` with a default set of happy-path handlers ([ADR-0007](./0007-route-tests-run-in-vitest-browser-mode.md)). Unit tests never use `msw/browser`.

## Considered Options

- **Fixtures made from the response schemas** — rejected. These modules exist to decode the response with that schema, so a fixture made from it can never fail the decode. Fixtures are fixed literals.
- **Fixtures from faker** — rejected. A unit failure must give the same result each time.
- **`expect()` inside a resolver** — rejected. MSW changes a throw in a resolver into a 500 response, so the report shows a confusing error, and the test passes if the resolver never runs. Keep the request in the resolver, and assert after the `await`.
- **One global MSW server for all unit tests** — rejected. Interceptors cost about 140 ms for each file. A global server made the suite 21–40% slower, to guard files that send no request. A server in two projects cost 3%.
- **Shared handlers in `packages/core`** — rejected. Test-only code does not go in the package that every app imports.
