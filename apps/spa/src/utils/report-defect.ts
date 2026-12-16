import { Failures, toFailure } from "@workspace/core/http/failure";
import {
  recordException,
  toReportedError,
} from "@workspace/core/telemetry/defect";
import { logger } from "@workspace/core/utils/logger";

import { appRuntime } from "@/lib/layers/runtime";

type DefectDetails = Parameters<typeof toReportedError>[1];

const sendDefect = async (
  name: string,
  cause: unknown,
  details: DefectDetails
): Promise<void> => {
  try {
    await appRuntime.runPromise(
      recordException(name, toReportedError(cause, details))
    );
  } catch (error) {
    logger.warn("A Defect did not go to telemetry", error);
  }
};

export const reportDefect = (
  name: string,
  cause: unknown,
  details?: DefectDetails
): void => {
  if (Failures.$is("Defect")(toFailure(cause))) {
    void sendDefect(name, cause, details);
  }
};
