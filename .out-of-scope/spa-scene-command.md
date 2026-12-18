# SPA Scene Command

This project does not have a command that opens one named state of the SPA (a "scene") and saves what it shows, such as `bun spa see login.pending`.

## Why this is out of scope

**It does not help the agent that needs it most.** The command needs Chromium, and the Claude sandbox blocks Chromium. The maintainer decided not to run Route Tests outside the sandbox. An agent there gets its browser proof from the `e2e` workflow ([ADR-0007](../docs/adr/0007-route-tests-run-in-vitest-browser-mode.md)).

**A scene map is a second list of states.** Route Tests already open the whole app at one URL, with MSW at the network boundary, and put it in states such as a slow login or a rejected login. A scene map repeats that setup. A typecheck can find a scene for a deleted route, but it cannot find a scene that no longer shows the correct state. A Route Test fails when the state is wrong.

**A failure already has a picture.** A failed Route Test saves a screenshot and a Playwright trace, and CI uploads them:

```bash
gh run download <run-id> -n spa-route-test-artifacts
```

**The built-app check is a different subject.** The request also included `--built`, which checks that the service worker of the production build becomes active. The failure that started this idea was a file listed two times in the precache list. `bun run check:precache` catches it without a browser, so that check is on the correct place of the testing ladder ([ADR-0013](../docs/adr/0013-the-testing-ladder.md)).

## What this decision does not cover

- **Pictures of a state that passes.** CI uploads the artifacts only on a failure. If agents need more, first consider a manual `e2e` run that always saves and uploads its traces. It needs no new command and no scene map.
- **A browser check of the built service worker.** No check starts the built worker, so a startup error that is not a duplicate precache entry can go to production. A `ci` check for this is a separate request.

## Prior requests

- #262: "spa: a command that shows one named scene to an agent"
