const PRECACHE_ENTRY =
  /\{"revision":(?:null|"(?<revision>[^"]*)"),"url":"(?<url>[^"]+)"\}/gu;

interface PrecacheVerdict {
  readonly ok: boolean;
  readonly message: string;
}

export const checkPrecache = (worker: string): PrecacheVerdict => {
  const revisionsByUrl = new Map<string, string[]>();

  for (const { groups } of worker.matchAll(PRECACHE_ENTRY)) {
    const url = groups?.url ?? "";
    const revision = groups?.revision ?? "no revision";
    revisionsByUrl.set(url, [...(revisionsByUrl.get(url) ?? []), revision]);
  }

  if (revisionsByUrl.size === 0) {
    return {
      ok: false,
      message: "check:precache: found no precache list in the service worker",
    };
  }

  const duplicates = [...revisionsByUrl].flatMap(([url, revisions]) =>
    revisions.length > 1 ? [`  ${url} (${revisions.join(", ")})`] : []
  );

  return duplicates.length === 0
    ? {
        ok: true,
        message: `check:precache: ${String(revisionsByUrl.size)} files, 0 duplicates`,
      }
    : {
        ok: false,
        message: [
          "check:precache: the service worker lists these files more than one time, and Workbox stops at startup if their revisions differ:",
          ...duplicates,
        ].join("\n"),
      };
};
