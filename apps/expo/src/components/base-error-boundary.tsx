import { Button, Column, Spacer } from "@expo/ui";
import { failureMessage, toFailure } from "@workspace/core/http/failure";
import type { ErrorBoundaryProps } from "expo-router";

import { AppHost } from "@/components/app-host";
import { AppText } from "@/components/app-text";
import { useReportDefect } from "@/hooks/use-report-defect";
import { useTranslation } from "@/providers/i18n/context";
import { TRACER_ERROR_BOUNDARY_ON_ERROR } from "@/shared/constants/global";

export const BaseErrorBoundary = ({ error, retry }: ErrorBoundaryProps) => {
  const { t } = useTranslation();

  useReportDefect(TRACER_ERROR_BOUNDARY_ON_ERROR, error);

  return (
    <AppHost style={{ flex: 1 }}>
      <Column
        spacing={12}
        style={{ height: "100%", paddingHorizontal: 20, width: "100%" }}
      >
        <Spacer flexible />
        <AppText
          testID="error-boundary-message"
          variant="heading"
          tone="danger"
        >
          {failureMessage(toFailure(error), t)}
        </AppText>
        <Button
          label={t("tryAgain")}
          onPress={() => {
            void retry();
          }}
        />
        <Spacer flexible />
      </Column>
    </AppHost>
  );
};
