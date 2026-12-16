import type { FailurePresenter } from "@workspace/core/http/failure";
import { toast } from "sonner";

import { useTranslation } from "@/providers/i18n/context";
import { TRACER_MUTATION_ON_ERROR } from "@/shared/constants/global";
import { reportDefect } from "@/utils/report-defect";

export const useFailurePresenter = (): FailurePresenter => {
  const { t } = useTranslation();

  return {
    translate: t,
    showError: (message) => {
      toast.error(message, { testId: "failure-toast" });
    },
    reportDefect: (cause) => {
      reportDefect(TRACER_MUTATION_ON_ERROR, cause);
    },
  };
};
