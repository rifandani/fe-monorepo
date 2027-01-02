import { redirect } from "@tanstack/react-router";
import { initI18n } from "@workspace/core/i18n/init";
import { catalogs, defaultLocale } from "@workspace/core/i18n/locale";
import type { Persistence } from "@workspace/core/persistence/persistence";
import { Effect, Schema } from "effect";
import { toast } from "sonner";

import { persistence } from "@/lib/layers/persistence";

const parseBase = "http://session-gate.invalid";
const loginPath = "/login";

const isPathOfThisApp = (value: string) => {
  if (!value.startsWith("/") || !URL.canParse(value, parseBase)) {
    return false;
  }

  const url = new URL(value, parseBase);

  return url.origin === parseBase && url.pathname !== loginPath;
};

const appPathSchema = Schema.String.check(
  Schema.makeFilter(isPathOfThisApp)
).pipe(Schema.brand("AppPath"));

export const loginSearchSchema = Schema.Struct({
  redirect: Schema.optionalKey(
    Schema.UndefinedOr(appPathSchema).pipe(
      Schema.catchDecoding(() => Effect.succeedSome(undefined))
    )
  ),
});

type LoginSearch = typeof loginSearchSchema.Type;

type Cause = "preload" | "enter" | "stay";

export const createSessionGate = ({
  localeAtom,
  registry,
  sessionAtom,
}: Pick<Persistence, "localeAtom" | "registry" | "sessionAtom">) => {
  const isSignedIn = () => registry.get(sessionAtom) !== null;

  const translate = (key: "alreadyLoggedIn" | "unauthorized") =>
    initI18n({
      fallbackLocale: defaultLocale,
      locale: registry.get(localeAtom),
      translations: catalogs,
    }).t(key);

  return {
    requireSession: ({
      cause,
      location,
    }: {
      cause: Cause;
      location: { href: string };
    }): void => {
      if (isSignedIn()) {
        return;
      }

      if (cause === "enter") {
        toast.error(translate("unauthorized"));
      }

      throw redirect({
        search: {
          redirect: location.href,
        },
        to: loginPath,
      });
    },

    requireNoSession: ({
      cause,
      search,
    }: {
      cause: Cause;
      search: LoginSearch;
    }): void => {
      if (!isSignedIn()) {
        return;
      }

      if (cause === "enter") {
        toast.info(translate("alreadyLoggedIn"));
      }

      throw redirect({ href: search.redirect ?? "/" });
    },

    watch: (router: { invalidate: () => Promise<void> }): (() => void) => {
      let signedIn = isSignedIn();

      return registry.subscribe(sessionAtom, () => {
        const now = isSignedIn();

        if (now === signedIn) {
          return;
        }

        signedIn = now;
        void router.invalidate();
      });
    },
  };
};

export const sessionGate = createSessionGate(persistence);
