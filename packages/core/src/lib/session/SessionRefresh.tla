---- MODULE SessionRefresh ----
\* Design Spec of the cross-tab Session Refresh (ADR-0010 "Cross-tab", ADR-0019).
\*
\* Some tabs share one store (localStorage) and one Session Lock. Each tab has
\* its own Session Machine and its own view of the Session (`sessionAtom`).
\* A token is an Access Token generation: 1..MaxTokens. NoSession (0) is a
\* stored `null`.
\*
\* Source of truth: `packages/core/src/lib/session/session-machine.ts`
\* (`provideSessionMachine`, the `refresh` actor, `withStoredSession`,
\* `refreshUnderLock`, `applyRefreshResult`) and `session-lock.ts`
\* (`SessionLock.withLock`).
\*
\* Not modelled: the network, the internals of Web Locks, timeouts, a reload
\* while the tab refreshes, and a rejected request with a token that the tab
\* does not hold (the refresh returns at once, so it is a stutter step).
EXTENDS Naturals, FiniteSets

CONSTANTS
  Tabs,              \* the open tabs, as model values
  MaxTokens,         \* bound: Access Token generations (logins plus successful refreshes)
  Lock,              \* TRUE: the refresh runs in `lock.withLock` (Broken Config: FALSE)
  ReadAfterRequest   \* TRUE: `withStoredSession` runs again after the request (Broken Config: FALSE)

NoSession == 0
NoHolder == "none"
Tokens == 1..MaxTokens
Phases == {"idle", "waiting", "requesting", "ending"}
Outcomes == {"tokens", "Rejected", "Failed"}

VARIABLES
  store,       \* the stored Session: the Access Token in localStorage, or NoSession
  view,        \* view[t]: the Session in the `sessionAtom` of tab t
  phase,       \* phase[t]: idle; waiting (refreshing, before the lock); requesting (request in flight); ending
  rejected,    \* rejected[t]: the Access Token that tab t refreshes, or NoSession
  holder,      \* the tab that holds the Session Lock, or NoHolder
  nextToken,   \* the next Access Token generation that the server or a login gives
  requests,    \* requests[k]: refresh requests sent for token k that did not get a "Failed" answer
  overwritten  \* history: a refresh response wrote over a Session that is not the rejected one

vars == <<store, view, phase, rejected, holder, nextToken, requests, overwritten>>

Init ==
  /\ store = 1
  /\ view = [t \in Tabs |-> 1]
  /\ phase = [t \in Tabs |-> "idle"]
  /\ rejected = [t \in Tabs |-> NoSession]
  /\ holder = NoHolder
  /\ nextToken = 2
  /\ requests = [k \in Tokens |-> 0]
  /\ overwritten = FALSE

\* Leaving `refreshing` interrupts the refresh Effect. The interruption
\* releases the lock if the tab holds it. A request in flight stays sent.
ReleasedBy(t) == IF holder = t THEN NoHolder ELSE holder

\* LOGIN: the `start` actor writes a new Session (`START`, handled at the root).
Login(t) ==
  /\ nextToken <= MaxTokens
  /\ store' = nextToken
  /\ view' = [view EXCEPT ![t] = nextToken]
  /\ nextToken' = nextToken + 1
  /\ phase' = [phase EXCEPT ![t] = "idle"]
  /\ rejected' = [rejected EXCEPT ![t] = NoSession]
  /\ holder' = ReleasedBy(t)
  /\ UNCHANGED <<requests, overwritten>>

\* SIGN_OUT: `END` goes to `ending`; the `end` actor writes null.
SignOut(t) ==
  /\ store' = NoSession
  /\ view' = [view EXCEPT ![t] = NoSession]
  /\ phase' = [phase EXCEPT ![t] = "idle"]
  /\ rejected' = [rejected EXCEPT ![t] = NoSession]
  /\ holder' = ReleasedBy(t)
  /\ UNCHANGED <<nextToken, requests, overwritten>>

\* RELOAD: a new page reads the store into a new `sessionAtom`.
\* As in the Model Test, a tab reloads only when it does not refresh.
Reload(t) ==
  /\ phase[t] = "idle"
  /\ view' = [view EXCEPT ![t] = store]
  /\ UNCHANGED <<store, phase, rejected, holder, nextToken, requests, overwritten>>

\* REQUEST_REJECTED: `idle` takes `ACCESS_REJECTED` with the Access Token of
\* the tab's own `sessionAtom`; the `refresh` actor checks `holdsToken` and
\* calls `lock.withLock`.
RequestRejected(t) ==
  /\ phase[t] = "idle"
  /\ view[t] # NoSession
  /\ phase' = [phase EXCEPT ![t] = "waiting"]
  /\ rejected' = [rejected EXCEPT ![t] = view[t]]
  /\ UNCHANGED <<store, view, holder, nextToken, requests, overwritten>>

\* The lock is granted. `refreshUnderLock` reads the store (`withStoredSession`,
\* `reloadSession`) and sends the request only if the store holds the
\* rejected token. NoSession: `endedInAnotherTab`, the lock is released and
\* the tab goes to `ending`. Another token: the tab keeps it and goes idle.
Acquire(t) ==
  /\ phase[t] = "waiting"
  /\ Lock => holder = NoHolder
  /\ view' = [view EXCEPT ![t] = store]
  /\ IF store = rejected[t]
       THEN /\ phase' = [phase EXCEPT ![t] = "requesting"]
            /\ requests' = [requests EXCEPT ![rejected[t]] = @ + 1]
            /\ holder' = IF Lock THEN t ELSE holder
            /\ UNCHANGED rejected
       ELSE /\ phase' = [phase EXCEPT ![t] = IF store = NoSession THEN "ending" ELSE "idle"]
            /\ rejected' = [rejected EXCEPT ![t] = NoSession]
            /\ UNCHANGED <<holder, requests>>
  /\ UNCHANGED <<store, nextToken, overwritten>>

\* The token that `applyRefreshResult` writes for an outcome.
Written(o) == IF o = "tokens" THEN nextToken ELSE NoSession

\* REFRESH_RESPONDS: the server answers the request of tab t. The second
\* `withStoredSession` and `applyRefreshResult` run in one task (ADR-0010,
\* "Known limits"), so they are one step here. The lock is released when the
\* task ends. "Rejected" writes null inside the lock, then goes to `ending`.
RefreshResponds(t, o) ==
  LET k == rejected[t]
      current == IF ReadAfterRequest THEN store ELSE view[t]
      applies == current = k /\ o # "Failed"
  IN
  /\ phase[t] = "requesting"
  /\ o = "tokens" => nextToken <= MaxTokens
  /\ store' = IF applies THEN Written(o) ELSE store
  /\ view' = [view EXCEPT ![t] = IF applies THEN Written(o) ELSE current]
  /\ nextToken' = IF applies /\ o = "tokens" THEN nextToken + 1 ELSE nextToken
  /\ phase' = [phase EXCEPT ![t] =
       IF current = NoSession \/ (applies /\ o = "Rejected") THEN "ending" ELSE "idle"]
  /\ rejected' = [rejected EXCEPT ![t] = NoSession]
  /\ holder' = ReleasedBy(t)
  /\ requests' = IF o = "Failed" THEN [requests EXCEPT ![k] = @ - 1] ELSE requests
  /\ overwritten' = (overwritten \/ (applies /\ store # k))

\* `ending` after a refusal or `endedInAnotherTab`: the `end` actor writes null.
End(t) ==
  /\ phase[t] = "ending"
  /\ store' = NoSession
  /\ view' = [view EXCEPT ![t] = NoSession]
  /\ phase' = [phase EXCEPT ![t] = "idle"]
  /\ UNCHANGED <<rejected, holder, nextToken, requests, overwritten>>

Next ==
  \E t \in Tabs :
    \/ Login(t) \/ SignOut(t) \/ Reload(t) \/ RequestRejected(t)
    \/ Acquire(t) \/ End(t)
    \/ \E o \in Outcomes : RefreshResponds(t, o)

\* The server answers each request, and the work of a tab goes on. Web Locks
\* grants the lock in order, so a waiting tab gets it (strong fairness).
\* People (login, sign-out, reload, rejected requests) get no fairness.
Spec ==
  /\ Init /\ [][Next]_vars
  /\ \A t \in Tabs :
       /\ SF_vars(Acquire(t))
       /\ WF_vars(\E o \in Outcomes : RefreshResponds(t, o))
       /\ WF_vars(End(t))

TypeOK ==
  /\ store \in {NoSession} \cup Tokens
  /\ view \in [Tabs -> {NoSession} \cup Tokens]
  /\ phase \in [Tabs -> Phases]
  /\ rejected \in [Tabs -> {NoSession} \cup Tokens]
  /\ holder \in {NoHolder} \cup Tabs
  /\ nextToken \in 2..(MaxTokens + 1)
  /\ requests \in [Tokens -> Nat]
  /\ overwritten \in BOOLEAN

\* Property 1: at most one refresh request for each stale Access Token.
\* A request that got "Failed" does not count: the server did not use the
\* refresh token, and the Session stays.
OneRequestPerToken == \A k \in Tokens : requests[k] <= 1

\* Property 2: a refresh response never writes over a Session that ended
\* (null) or that changed in another tab.
NoWriteOverOtherSession == ~overwritten

\* Property 3: each refreshing tab returns to idle.
RefreshEnds == \A t \in Tabs : phase[t] # "idle" ~> phase[t] = "idle"
====
