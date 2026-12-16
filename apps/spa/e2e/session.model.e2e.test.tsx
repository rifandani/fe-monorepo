import { Http } from "@workspace/core/http/http";
import { sessionActivityAtom } from "@workspace/core/session/session";
import { assertTestCoverage, testPaths } from "@xstate/test";
import type { TestSut } from "@xstate/test";
import { Effect } from "effect";
import { HttpClientRequest } from "effect/http";
import { http, HttpResponse } from "msw";
import { toast } from "sonner";
import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createMachine } from "xstate";
import type { EventFrom, SnapshotFrom } from "xstate";

import { persistence } from "@/lib/layers/persistence";
import { appRuntime } from "@/lib/layers/runtime";
import { queryClient } from "@/providers/query/client";

import { loginForm, submittingText } from "./support/login-form";
import { api, emily, emilySession, worker } from "./support/network";
import {
  currentPath,
  currentSession,
  renderRoute,
} from "./support/render-route";
import { resetApp } from "./support/reset-app";

type LoginResult = "accepted" | "refused";

type RefreshResult = "tokens" | "refused" | "failed";

const sessionUiModel = createMachine({
  id: "sessionUi",
  initial: "signedOut",
  states: {
    signedOut: {
      initial: "form",
      states: {
        form: {
          on: {
            SUBMIT_LOGIN: { target: "submitting" },
          },
        },
        submitting: {
          on: {
            SUBMIT_AGAIN: { target: "submitting" },
            LOGIN_SUCCEEDS: { target: "#sessionUi.signedIn" },
            LOGIN_REFUSED: { target: "wrongCredentials" },
          },
        },
        wrongCredentials: {
          on: {
            SUBMIT_LOGIN: { target: "submitting" },
          },
        },
      },
    },
    signedIn: {
      initial: "idle",
      on: {
        SIGN_OUT: { target: "#sessionUi.signedOut" },
      },
      states: {
        idle: {
          on: {
            REQUEST_REJECTED: { target: "refreshing" },
          },
        },
        refreshing: {
          on: {
            REFRESH_SUCCEEDS: { target: "idle" },
            REFRESH_FAILS: { target: "idle" },
            REFRESH_REFUSED: { target: "#sessionUi.signedOut" },
          },
        },
      },
    },
  },
});

type ModelSnapshot = SnapshotFrom<typeof sessionUiModel>;

type ModelEvent = EventFrom<typeof sessionUiModel>;

const protectedPath = "e2e/protected";

const profileMenuButton = () =>
  page.getByRole("button", { name: /account|akun/iu });

const refreshSpinner = () =>
  page.getByRole("progressbar", {
    name: /refreshing your session|memperbarui sesi/iu,
  });

const rejectedRequest = Effect.gen(function* () {
  const client = yield* Http;

  yield* client.execute(HttpClientRequest.get(protectedPath));
}).pipe(Effect.ignore);

const refusedLogin = () =>
  HttpResponse.json({ message: "Invalid credentials" }, { status: 400 });

const refusedRefresh = () =>
  HttpResponse.json({ message: "refused" }, { status: 401 });

const failedRefresh = () =>
  HttpResponse.json({ message: "failed" }, { status: 500 });

const dismissToasts = async () => {
  toast.dismiss();
  await expect.element(loginForm().mutationError).not.toBeInTheDocument();
};

const submitLogin = async () => {
  const { usernameInput, passwordInput, submitButton } = loginForm();

  await dismissToasts();
  await usernameInput.fill(emily.username);
  await passwordInput.fill(emily.password);
  await submitButton.click();
};

const createSession = async () => {
  const rejectedTokens = new Set<string>();
  const waitingLogins: ((result: LoginResult) => void)[] = [];
  const waitingRefreshes: ((result: RefreshResult) => void)[] = [];
  let refreshes = 0;
  let issuedAccessToken = emilySession.accessToken;

  worker.use(
    http.post(api("auth/login"), async () => {
      const { promise, resolve } = Promise.withResolvers<LoginResult>();
      waitingLogins.push(resolve);
      const result = await promise;

      return result === "accepted"
        ? HttpResponse.json(emilySession)
        : refusedLogin();
    }),
    http.get(api(protectedPath), ({ request }) => {
      const token = request.headers
        .get("Authorization")
        ?.replace("Bearer ", "");

      return token !== undefined && rejectedTokens.has(token)
        ? HttpResponse.json({ message: "Unauthorized" }, { status: 401 })
        : HttpResponse.json({});
    }),
    http.post(api("auth/refresh"), async () => {
      const { promise, resolve } = Promise.withResolvers<RefreshResult>();
      waitingRefreshes.push(resolve);
      const result = await promise;

      if (result === "refused") {
        return refusedRefresh();
      }

      if (result === "failed") {
        return failedRefresh();
      }

      refreshes += 1;
      issuedAccessToken = `e2e-access-${String(refreshes)}`;

      return HttpResponse.json({
        accessToken: issuedAccessToken,
        refreshToken: `e2e-refresh-${String(refreshes)}`,
      });
    })
  );

  const respondToRefresh = async (result: RefreshResult) => {
    await expect.poll(() => waitingRefreshes.length).toBeGreaterThan(0);
    waitingRefreshes.shift()?.(result);
  };

  const expectOneWaitingLogin = async () => {
    await expect.poll(() => waitingLogins.length).toBe(1);
  };

  const respondToLogin = async (result: LoginResult) => {
    await expectOneWaitingLogin();
    waitingLogins.shift()?.(result);
  };

  const send = async (event: ModelEvent) => {
    switch (event.type) {
      case "SUBMIT_LOGIN": {
        await submitLogin();
        await expectOneWaitingLogin();
        break;
      }

      case "SUBMIT_AGAIN": {
        await userEvent.type(loginForm().passwordInput, "{Enter}");
        break;
      }

      case "LOGIN_SUCCEEDS": {
        issuedAccessToken = emilySession.accessToken;
        await respondToLogin("accepted");
        break;
      }

      case "LOGIN_REFUSED": {
        await respondToLogin("refused");
        break;
      }

      case "SIGN_OUT": {
        await profileMenuButton().click();
        await page.getByRole("menuitem", { name: /logout|keluar/iu }).click();
        break;
      }

      case "REQUEST_REJECTED": {
        const token = currentSession()?.accessToken;

        if (token !== undefined) {
          rejectedTokens.add(token);
        }

        appRuntime.runFork(rejectedRequest);
        break;
      }

      case "REFRESH_SUCCEEDS": {
        await respondToRefresh("tokens");
        break;
      }

      case "REFRESH_FAILS": {
        await respondToRefresh("failed");
        break;
      }

      case "REFRESH_REFUSED": {
        await respondToRefresh("refused");
        break;
      }

      default: {
        throw new Error(`Unknown event ${JSON.stringify(event)}`);
      }
    }
  };

  const dispose = async () => {
    for (const answer of waitingLogins.splice(0)) {
      answer("refused");
    }

    for (const release of waitingRefreshes.splice(0)) {
      release("failed");
    }

    await expect
      .poll(() => persistence.registry.get(sessionActivityAtom))
      .toBe("idle");
    await expect.poll(() => queryClient.isMutating()).toBe(0);
    await dismissToasts();
    await resetApp();
  };

  const check = async () => {
    if (currentSession() === null) {
      return;
    }

    await expect
      .poll(() => currentSession()?.accessToken)
      .toBe(issuedAccessToken);
  };

  await renderRoute("/login");

  return { send, check, dispose };
};

const expectSignedOut = async () => {
  await expect.poll(currentPath).toBe("/login");
  await expect.element(loginForm().usernameInput).toBeVisible();
  expect(currentSession()).toBeNull();
};

const expectSignedIn = async () => {
  await expect.poll(currentPath).toBe("/");
  await expect.element(profileMenuButton()).toBeVisible();
  expect(currentSession()).not.toBeNull();
};

const sessionUiSut: TestSut<ModelSnapshot, ModelEvent> = {
  create: createSession,
};

describe("session through the UI", () => {
  test("the pages follow the Session Model on every edge of its graph", async () => {
    const { coverage } = await testPaths(sessionUiModel, {
      pathGenerator: "edges",
      sut: sessionUiSut,
      states: {
        "signedOut.form": async () => {
          await expectSignedOut();
          await expect
            .element(loginForm().mutationError)
            .not.toBeInTheDocument();
        },
        "signedOut.submitting": async () => {
          const { submitButton, mutationError } = loginForm();

          await expectSignedOut();
          expect(queryClient.isMutating()).toBe(1);
          await expect.element(submitButton).toBeDisabled();
          await expect.element(submitButton).toMatchTextContent(submittingText);
          await expect.element(mutationError).not.toBeInTheDocument();
        },
        "signedOut.wrongCredentials": async () => {
          await expectSignedOut();
          await expect.element(loginForm().mutationError).toBeVisible();
        },
        "signedIn.idle": async () => {
          await expectSignedIn();
          await expect.element(refreshSpinner()).not.toBeInTheDocument();
        },
        "signedIn.refreshing": async () => {
          await expectSignedIn();
          await expect.element(refreshSpinner()).toBeVisible();
        },
      },
    });

    assertTestCoverage(coverage, { transitions: 1, stateNodes: 1 });
  });
});
