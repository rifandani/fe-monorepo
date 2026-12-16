import type { FailurePresenter } from "@workspace/core/http/failure";

import { useTranslation } from "@/providers/i18n/context";
import { TRACER_MUTATION_ON_ERROR } from "@/shared/constants/global";
import { logger } from "@/utils/logger";
import { reportDefect } from "@/utils/report-defect";
import { toast } from "@/utils/toast";

export const useFailurePresenter = (): FailurePresenter => {
  const { t } = useTranslation();

  return {
    translate: t,
    showError: (message) => {
      toast.show(message, { preset: "error" });
    },
    reportDefect: (cause) => {
      logger.error("mutation.onError", cause);
      reportDefect(TRACER_MUTATION_ON_ERROR, cause);
    },
  };
};
