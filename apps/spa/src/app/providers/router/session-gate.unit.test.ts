import { fc, test } from "@fast-check/vitest";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import type { AuthLoginResponseSchema } from "@workspace/core/auth/schemas";
import { userIdSchema } from "@workspace/core/auth/schemas";
import {
  emailStringSchema,
  urlStringSchema,
} from "@workspace/core/http/schemas";
import { makePersistence } from "@workspace/core/persistence/persistence";
import {
  endSession,
  Session,
  startSession,
} from "@workspace/core/session/session";
import { SessionRefresh } from "@workspace/core/session/session-refresh";
import { Effect, Layer, Schema } from "effect";
import { KeyValueStore } from "effect/persistence";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createSessionGate,
  loginSearchSchema,
} from "@/app/providers/router/session-gate";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), info: vi.fn() } }));

const ada: AuthLoginResponseSchema = {
  accessToken: "access",
  email: emailStringSchema.make("ada@example.com"),
  firstName: "Ada",
  gender: "female",
  id: userIdSchema.make(1),
  image: urlStringSchema.make("https://example.com/ada.png"),
  lastName: "Lovelace",
  refreshToken: "refresh",
  username: "ada",
};

const setup = async (
  initialEntry: string,
  signedIn = false,
  locale: "en-us" | "id-id" = "en-us"
) => {
  const persistence = makePersistence(
    {
      session: KeyValueStore.layerMemory,
      preferences: KeyValueStore.layerMemory,
    },
    {
      defaultLocale: () => locale,
    }
  );

  const session = Session.layer(persistence).pipe(
    Layer.provide(SessionRefresh.layerRejecting)
  );

  const run = async <A>(effect: Effect.Effect<A, never, Session>) =>
    // oxlint-disable-next-line effect-tests/no-manual-effect-runtime-in-tests -- the router under test is Promise-based, so the test drives the Session from outside an Effect test
    await Effect.runPromise(effect.pipe(Effect.provide(session)));

  if (signedIn) {
    await run(startSession(ada));
  }

  const gate = createSessionGate(persistence);
  const rootRoute = createRootRoute();

  const homeRoute = createRoute({
    beforeLoad: gate.requireSession,
    getParentRoute: () => rootRoute,
    path: "/",
  });

  const loginRoute = createRoute({
    beforeLoad: gate.requireNoSession,
    getParentRoute: () => rootRoute,
    path: "/login",
    validateSearch: Schema.toStandardSchemaV1(loginSearchSchema),
  });

  const router = createRouter({
    isServer: false,
    history: createMemoryHistory({ initialEntries: [initialEntry] }),
    routeTree: rootRoute.addChildren([homeRoute, loginRoute]),
  });

  await router.load();

  return {
    gate,
    href: () => router.history.location.href,
    router,
    signIn: async () => {
      await run(startSession(ada));
    },
    signOut: async () => {
      await run(endSession);
    },
  };
};

const decode = Schema.decodeUnknownSync(loginSearchSchema);

const appOrigin = "https://app.example";

const craftedRedirectArb = fc
  .tuple(
    fc.constantFrom(
      "/",
      "//",
      "/\\",
      "\\",
      "/\t/",
      "/\n/",
      " /",
      "https:",
      // oxlint-disable-next-line no-script-url -- the test feeds an attack string to the guard
      "javascript:"
    ),
    fc.oneof(fc.string(), fc.domain(), fc.webUrl())
  )
  .map(([prefix, rest]) => `${prefix}${rest}`);

const redirectCandidateArb = fc.oneof(
  fc.string(),
  fc.webUrl(),
  craftedRedirectArb
);

const appPathArb = fc
  .array(fc.webSegment().map((segment) => `s${segment}`))
  .map((segments) => `/${segments.join("/")}`);

describe("requireSession", () => {
  beforeEach(() => {
    vi.mocked(toast.error).mockClear();
  });

  it("should let a signed-in person open the page", async () => {
    const app = await setup("/", true);

    expect(app.href()).toBe("/");
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("should send a signed-out person to login with this page to come back to, and say why", async () => {
    const app = await setup("/");

    expect(app.href()).toBe("/login?redirect=%2F");
    expect(toast.error).toHaveBeenCalledExactlyOnceWith(
      "Unauthorized. Please login first"
    );
  });

  it("should translate the unauthorized toast for the active locale", async () => {
    await setup("/", false, "id-id");

    expect(toast.error).toHaveBeenCalledExactlyOnceWith(
      "Tidak diizinkan. Silakan masuk terlebih dahulu"
    );
  });
});

describe("requireNoSession", () => {
  beforeEach(() => {
    vi.mocked(toast.info).mockClear();
  });

  it("should let a signed-out person open the login", async () => {
    const app = await setup("/login");

    expect(app.href()).toBe("/login");
    expect(toast.info).not.toHaveBeenCalled();
  });

  it("should send a signed-in person home, and say why", async () => {
    const app = await setup("/login", true);

    expect(app.href()).toBe("/");
    expect(toast.info).toHaveBeenCalledExactlyOnceWith("Already logged in");
  });

  it("should translate the already-logged-in toast for the active locale", async () => {
    await setup("/login", true, "id-id");

    expect(toast.info).toHaveBeenCalledExactlyOnceWith("Sudah masuk");
  });

  it("should send a signed-in person to the page that the redirect names", async () => {
    const app = await setup("/login?redirect=%2F%3Ftab%3D2", true);

    expect(app.href()).toBe("/?tab=2");
  });

  it("should not follow a redirect that leaves the app", async () => {
    const app = await setup("/login?redirect=https%3A%2F%2Fevil.example", true);

    expect(app.href()).toBe("/");
  });
});

describe("watch", () => {
  beforeEach(() => {
    vi.mocked(toast.error).mockClear();
    vi.mocked(toast.info).mockClear();
  });

  it("should leave the page when End Session runs, and not blame the person", async () => {
    const app = await setup("/", true);
    app.gate.watch(app.router);

    await app.signOut();

    await vi.waitFor(() => {
      expect(app.href()).toBe("/login?redirect=%2F");
    });
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("should leave the login when Session Start runs, and go back to where the person was", async () => {
    const app = await setup("/login?redirect=%2F%3Ftab%3D2");
    app.gate.watch(app.router);

    await app.signIn();

    await vi.waitFor(() => {
      expect(app.href()).toBe("/?tab=2");
    });
    expect(toast.info).not.toHaveBeenCalled();
  });

  it("should go home after a login that has no redirect", async () => {
    const app = await setup("/login");
    app.gate.watch(app.router);

    await app.signIn();

    await vi.waitFor(() => {
      expect(app.href()).toBe("/");
    });
  });

  it("should not reload the router when a Session replaces a Session", async () => {
    const app = await setup("/", true);
    const invalidate = vi.spyOn(app.router, "invalidate");
    app.gate.watch(app.router);

    await app.signIn();
    await app.signIn();

    expect(invalidate).not.toHaveBeenCalled();
  });

  it("should stop reloading after the returned function runs", async () => {
    const app = await setup("/", true);
    const invalidate = vi.spyOn(app.router, "invalidate");
    const stop = app.gate.watch(app.router);
    stop();

    await app.signOut();

    expect(invalidate).not.toHaveBeenCalled();
  });
});

describe("loginSearchSchema", () => {
  it("should keep a redirect that is a path of this app", () => {
    for (const value of ["/", "/?tab=2", "/a/b?c=d#e"]) {
      const search = decode({ redirect: value });

      expect(search).toStrictEqual({ redirect: value });
    }
  });

  it("should drop a redirect that is not a path of this app, or that is the login", () => {
    const values = [
      42,
      "",
      "home",
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "/\t/evil.example",
      "/login",
      "/login?redirect=%2F",
    ];

    for (const value of values) {
      const search = decode({ redirect: value });

      expect(search).toStrictEqual({ redirect: undefined });
    }
  });

  it("should accept a search with no redirect and ignore every other key", () => {
    const empty = decode({});
    const other = decode({ other: 1 });

    expect(empty).toStrictEqual({});
    expect(other).toStrictEqual({});
  });

  test.prop([redirectCandidateArb])(
    "should never keep a redirect that leaves the app or opens the login",
    (value) => {
      const { redirect } = decode({ redirect: value });

      const target = new URL(redirect ?? "/", appOrigin);

      expect(target.origin).toBe(appOrigin);
      expect(target.pathname).not.toBe("/login");
    }
  );

  test.prop([appPathArb, fc.webQueryParameters(), fc.webFragments()])(
    "should always keep a path of this app as it is",
    (path, query, fragment) => {
      const value = `${path}?${query}#${fragment}`;

      const search = decode({ redirect: value });

      expect(search).toStrictEqual({ redirect: value });
    }
  );
});
