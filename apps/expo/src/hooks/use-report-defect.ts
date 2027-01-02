import { useEffect } from "react";

import { reportDefect } from "@/utils/report-defect";

export const useReportDefect = (name: string, cause: unknown): void => {
  useEffect(() => {
    if (cause !== null && cause !== undefined) {
      reportDefect(name, cause);
    }
  }, [name, cause]);
};
