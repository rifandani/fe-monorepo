# DAST scans the deployed SPA, not a preview server

The OWASP ZAP baseline scan (`.github/workflows/dast.yml`) scans the deployed URL in the `SPA_TARGET_URL` repository variable. It fails on **Medium**, not High. This repository has no active scan. All three come from one fact: `apps/spa` is a static bundle. Its security surface is in its hosting configuration and in an API that another repository owns.

A **baseline scan** is passive: it requests URLs and reads the responses. An **active scan** sends attack payloads.

## Why

- **Not a preview server.** For a static SPA, the baseline findings are almost all missing response headers. The hosting configuration sets those headers, and `vite preview` does not read it. A scan of `vite preview` would report the same headers after each fix, and a gate that cannot go green gets turned off. The cost: the result comes after the merge. That is acceptable, because the scan gates nothing.
- **Medium, not High.** A static bundle has no server-side logic, so a High cannot occur. A High threshold would always be green, and a green check looks like assurance.
- **No active scan.** Each form posts to the API of another repository. An active scan from here would attack a host that we do not own. Active scans belong in the API repository.

## Consequences

- The workflow does nothing until `SPA_TARGET_URL` is set. The job is skipped, and nothing else tells you.
- A local run (`bun zap:spa:serve`) uses `vite preview`. It can test the plan, but it cannot verify a header fix.
- The plan lists the routes by hand, because the spider cannot find client-rendered routes. Add each new route to `.github/security/zap/spa-baseline.yaml`.

## Considered Options

- **Seed the crawl from `sitemap.xml`** — rejected. The committed file contains `localhost` URLs, so the scan would find nothing and report green.
- **ZAP `ajaxSpider`** — rejected. It runs the app JavaScript, which sends requests to the API of another owner. Not running JavaScript is a containment control.
- **A local server that copies the production headers** — rejected. We would own a copy of the host's header rules, to get what a scan of the deployment gives for free.
- **`zaproxy/action-baseline`** — rejected. Its inputs are not a file that you can run locally. One plan file for local runs and CI is worth more than simpler suppressions.
