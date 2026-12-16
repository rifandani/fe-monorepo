import { useEffect } from "react";

import { reportDefect } from "@/utils/report-defect";

export const useReportDefect = (name: string, cause: unknown): void => {
  useEffect(() => {
    reportDefect(name, cause);
  }, [name, cause]);
};
