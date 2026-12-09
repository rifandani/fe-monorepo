# The Session lifecycle is an XState machine on Effect

The Session lifecycle (Session Start, Session Refresh and End Session) runs as one XState statechart, the Session Machine (`packages/core/src/lib/session/session-machine.ts`). `@xstate/effect` hosts it on the Effect runtime: the actor lives as long as the app runtime, and its work runs as Effects with the app services and tracing.

A hand-written refresh can share one promise, but login and sign-out interruptions and the refused-versus-failed rule then become flags around it. The statechart names these states, and graph tools can show them.

- **The machine holds only the work that runs now** (`idle`, `starting`, `refreshing`, `ending`). The Session data stays in `sessionAtom`, so there is one copy. In each state other than `idle`, the invoked task is the only code that writes `sessionAtom`.
- **The machine is a static definition.** Each transition has a literal target, so `machineToJSON` exports the whole graph, and a test keeps it complete. `provideSessionMachine` gives the real work with `machine.provide({ actors })`.
- **`SessionRefresh` is the seam between `Session` and `Http`.** `Http` needs `Session`, so `Session` cannot need `Http`. The live adapter sends the refresh through `Http` without a Session. Tests give a rejecting adapter or a stub.

Library roles: Effect for services, layers, errors and tracing. Effect Atom for client state and React. TanStack Query for server state. TanStack Form for form state. XState for flows whose next step depends on the current step.

## When boolean flags become a machine

- **The next step depends on the current step:** use an XState machine.
- **The flags change independently:** keep the flags. Put their transitions in one pure function with unit tests (for example `resolveSwPrompt` in `apps/spa/src/utils/sw.ts`).

The `state/no-boolean-flag-cluster` lint rule warns about 3 or more boolean `useState` values in one function, or 3 or more boolean module-level `let` values. If the flags are independent, write the pure function, then disable the rule on that line with a reason.

## What the machine guarantees

- **Single flight.** A 401 sends `ACCESS_REJECTED`, and only `idle` accepts it. Thus one refresh serves all requests that were rejected at the same time. A rejection with a token that is no longer current sends no request.
- **Login and sign-out win.** The root handles `START` and `END`, and leaving `refreshing` interrupts the refresh. A stale refresh cannot write over a new login, and a sign-out does not wait for the network.
- **Refused versus failed.** Only a 401 or 403 on the refresh ends the Session. Any other failure keeps it, because the server did not say that it is not valid.
- **One retry.** `Http` sends the rejected request one more time with the new Access Token.

## Cross-tab

The tabs of one browser share one stored Session, but each tab has its own machine. When the Access Token expires, two tabs can send a refresh with the same refresh token. A server that rotates refresh tokens refuses the second one, and the Session ends in both tabs.

- **A Session Lock around the request.** The spa uses Web Locks (`navigator.locks`). Expo has one app instance and uses a memory lock.
- **Read the store again under the lock.** If the stored Access Token changed, another tab finished a refresh or a login: keep that Session and send no request. If the store is empty, another tab ended the Session: go to `ending`, so `onEnd` runs in this tab too.
- **Read the store again before the write.** Write the new tokens only if the store still holds the rejected token. If not, the other tab wins.
- **Write before the lock is released.** On a refusal, discard the Session inside the lock, so the next tab does not send the refused token again.
- **No `storage` events.** Each tab has one writer of `sessionAtom`.

[ADR-0019](./0019-spec-checks-use-everystate.md) checks every order of these events in a model of this design.

### Known limits

- `reloadSession` and the store write run in one task. `localStorage` gives a tab the writes of other tabs only between tasks.
- A login in another tab between a refusal and `ending` is discarded. The window is a few microtasks.
- If the tab that holds the lock reloads while its request is in flight, the response is lost. The new page can send the same refresh token again, and a rotating server ends the Session. Only the server can fix this: accept a reused refresh token for a short time, and return the same new tokens.

## Considered Options

- **401 ends the Session** (the old behavior) — rejected. Each expired Access Token signed the person out, and the refresh token was never used.
- **One leader tab that refreshes for all tabs** — rejected. It needs leader election and a hand-over. A lock gives the same single flight with less state.
- **Follow `storage` events** — rejected. It adds a second writer, and it does not stop two requests that start at the same time.
- **The Session in the machine context, synced to the atom** — rejected. There would be two copies, and observers would see changes in different orders.
- **Transition functions that write the atom** — replaced. Graph tools cannot see their targets.
- **`createActorAtoms` or `useMachine`** — rejected. They start their own actor outside the app runtime. `Http` and React must share one actor.

## Consequences

- `xstate` and `@xstate/effect` are beta, pinned exactly, and `@xstate/effect` is experimental. Read the vendored source in `repos/xstate` before an upgrade.
- The `xstate-effect/no-inline-effect` lint rule is on: an inline Effect in an action never runs.
- The machine has no persisted snapshot. After a restart it starts in `idle`.
