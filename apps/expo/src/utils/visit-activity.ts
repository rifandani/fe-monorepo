import type { Visit } from "@workspace/core/telemetry/visit";
import type { AppStateStatus } from "react-native";

interface AppStateSource {
  readonly currentState: string | null | undefined;
  readonly addEventListener: (
    type: "change",
    listener: (state: AppStateStatus) => void
  ) => object;
}

export const watchVisitAppState = (
  appState: AppStateSource,
  visit: Pick<Visit, "background" | "foreground">
): void => {
  if (appState.currentState === "active") {
    visit.foreground();
  }

  appState.addEventListener("change", (state) => {
    if (state === "active") {
      visit.foreground();
    } else if (state === "background") {
      visit.background();
    }
  });
};
