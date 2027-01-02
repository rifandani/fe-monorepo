# Expected failures and defects

A bug and a refusal from the server got the same toast. The toast showed the text of any `Error`, also of a bug, and no code sent the bug to telemetry. Now core puts each failure in one of two classes, and the UI and telemetry treat the two classes differently. A lint rule cannot know which errors are expected, so this ADR states the rule, and the unit tests of the classifier hold it.

**Expected Failure**, **Defect** and **Author Error** are defined in [`packages/core/GLOSSARY.md`](../../packages/core/GLOSSARY.md).

## Decisions

- **Core classifies a failure.** `toFailure(cause)` (`@workspace/core/http/failure`) gives `Expected` (a Translation Key, and a server message if there is one) or `Defect` (the cause):

  | Cause | Failure |
  | --- | --- |
  | `HttpResponseError` | `Expected`, `errorRequestRejected` |
  | `TimeoutError` of a not-idempotent mutation | `Expected`, `errorUnknownOutcome` |
  | `TimeoutError` | `Expected`, `errorTimeout` |
  | `HttpClientError` with a `TransportError` (also a dropped connection while reading the response body) | `Expected`, `errorNetwork` |
  | Any other cause, also a `SchemaError` | `Defect` |

- **The server message goes before the translation.** The server knows why it refused, and the client does not. Only a non-empty message in an Error Envelope is shown. A plain-text or HTML body is never shown.
- **A Defect shows a generic message.** The text of the cause never goes to the UI. It is for developers, it is in English only, and it can contain internal detail.
- **A Defect goes to telemetry. An Expected Failure does not.** Each app gives a `FailurePresenter` (a toast and a defect reporter). The app owns its telemetry adapter, because core has no tracer ([ADR-0006](./0006-core-owns-the-effect-seams.md)).
- **Each app reports a Defect through one function,** `reportDefect(name, cause, details?)` (`@/utils/report-defect`). `details` holds extra attributes, for example the component stack. It classifies the cause with `toFailure` and drops an Expected Failure, so no call site can send one. It also owns the fiber, so a call site needs no lint suppression. Do not call `recordException` in other app code.
- **The Expo error boundary shows the same text as a toast** (`failureMessage`), never the name or the message of the error.
- **A mutation presents its failure one time,** in the `onError` that `withRetrySafety` adds. Inline error text only renders the message, and does not report.

## Author errors

An Author Error is for the developer who must change the code or the setup: a missing env variable, a Feature Flag with no definition, a lint finding.

- **The message gives the location, the rejected value and a fix.** `authorErrorMessage(problem, reason, fix)` (`@workspace/core/utils/author-error`) builds `<problem>. <reason>. Fix: <fix>.` Lint rules with a budget use `budgetMessage`.
- **Env variables use `makeEnvVar`** (`@workspace/core/config/env-var`). Each app gives its fix (which env file or command to change).
- **Only public values go into a message.** `makeEnvVar` shows the value, so use it only for client values (`VITE_*`, `EXPO_PUBLIC_*`). Read a private value with `Config.Redacted`.
- **An Author Error is not an Expected Failure.** If one reaches `toFailure`, it is a Defect.

## Considered Options

- **Always show the translation, never the server message** — rejected. A login with wrong credentials would say "The server could not complete the request".
- **A translated message for each status code** — rejected for now. No screen needs a different text for a 403 and a 422.
- **Keep the default `ConfigError` text** — rejected. It does not give the rejected value or the file to change.

## Consequences

- The server message does not go through a Message Catalog, so a person who uses `id-id` can see English. When the API gives error codes, map them to Translation Keys and remove the server message.
- A new expected error needs a case in `toFailure`, a key in `failureMessageKeys`, and a translation in each Message Catalog. Until then it is a Defect, which is the safe default.
- `makeEnvVar` changes a missing variable into a failure, so a `Config.withDefault` after it has no effect. Put the default before it, or in the schema.
- No check reads the text of an Author Error. Code review compares it with this ADR.
