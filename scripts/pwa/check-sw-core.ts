interface ServiceWorkerReport {
  readonly active: boolean;
  readonly waitedMs: number;
  readonly workerStatus: string | null;
  readonly registrationError: string | null;
  readonly workerErrors: readonly string[];
  readonly pageErrors: readonly string[];
  readonly failedRequests: readonly string[];
}

interface ServiceWorkerVerdict {
  readonly ok: boolean;
  readonly message: string;
}

const NO_ERROR_HINT =
  "The browser reported no error. Make sure that the app registers /sw.js in the production build.";

const section = (title: string, lines: readonly string[]): string[] =>
  lines.length === 0
    ? []
    : [`${title}:`, ...[...new Set(lines)].map((line) => `  ${line}`)];

export const checkServiceWorker = (
  report: ServiceWorkerReport
): ServiceWorkerVerdict => {
  const waited = `${String(report.waitedMs)} ms`;

  if (report.active) {
    return {
      ok: true,
      message: `check:sw: the service worker became active in ${waited}`,
    };
  }

  const status = report.workerStatus ?? "no worker";

  const details = [
    ...section(
      "Registration error",
      report.registrationError === null ? [] : [report.registrationError]
    ),
    ...section("Service worker errors", report.workerErrors),
    ...section(
      "Page errors",
      report.workerErrors.length === 0 ? report.pageErrors : []
    ),
    ...section("Failed requests", report.failedRequests),
  ];

  return {
    ok: false,
    message: [
      `check:sw: the service worker did not become active in ${waited} (last status: ${status})`,
      ...(details.length === 0 ? [NO_ERROR_HINT] : details),
    ].join("\n"),
  };
};
