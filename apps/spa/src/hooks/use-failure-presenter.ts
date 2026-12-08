import type { FailurePresenter } from "@workspace/core/http/failure";
import {
  recordException,
  toReportedError,
} from "@workspace/core/telemetry/defect";
import { toast } from "sonner";

import { appRuntime } from "@/lib/layers/runtime";
import { useTranslation } from "@/providers/i18n/context";
import { TRACER_MUTATION_ON_ERROR } from "@/shared/constants/global";

export const useFailurePresenter = (): FailurePresenter => {
  const { t } = useTranslation();

  return {
    translate: t,
    showError: (message) => {
      toast.error(message, { testId: "failure-toast" });
    },
    reportDefect: (cause) => {
      // oxlint-disable-next-line landmines/no-unowned-task -- appRuntime owns the fiber and interrupts it on dispose; recordException cannot fail
      appRuntime.runFork(
        recordException(TRACER_MUTATION_ON_ERROR, toReportedError(cause))
      );
    },
  };
};
