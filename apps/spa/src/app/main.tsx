import { createRoot } from "react-dom/client";

import { Entry } from "@/app/entry";
import { visit } from "@/lib/layers/visit";
import {
  TRACER_REACT_ENTRY_ON_CAUGHT_ERROR,
  TRACER_REACT_ENTRY_ON_RECOVERABLE_ERROR,
  TRACER_REACT_ENTRY_ON_UNCAUGHT_ERROR,
} from "@/shared/constants/global";
import { reportDefect } from "@/utils/report-defect";
import { deliverTelemetryOnHide } from "@/utils/telemetry-delivery";
import { watchVisitInput } from "@/utils/visit-activity";
import { reportWebVitals } from "@/utils/web-vitals";

import "@/styles/globals.css";

deliverTelemetryOnHide();

watchVisitInput(globalThis, visit);

reportWebVitals();

const root = document.querySelector("#root");

if (!(root instanceof HTMLElement)) {
  throw new TypeError(
    "Root element not found. Did you forget to add it to your index.html? Or maybe the id attribute got mispelled?"
  );
}

createRoot(root, {
  onCaughtError: (error, { componentStack }) => {
    reportDefect(TRACER_REACT_ENTRY_ON_CAUGHT_ERROR, error, { componentStack });
  },
  onRecoverableError: (error, { componentStack }) => {
    reportDefect(TRACER_REACT_ENTRY_ON_RECOVERABLE_ERROR, error, {
      componentStack,
    });
  },
  onUncaughtError: (error, { componentStack }) => {
    reportDefect(TRACER_REACT_ENTRY_ON_UNCAUGHT_ERROR, error, {
      componentStack,
    });
  },
}).render(<Entry />);
