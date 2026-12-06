import { Button, Column, Spacer } from "@expo/ui";
import type { ErrorBoundaryProps } from "expo-router";

import { AppHost } from "@/components/app-host";
import { AppText } from "@/components/app-text";

export const BaseErrorBoundary = ({ error, retry }: ErrorBoundaryProps) => (
  <AppHost style={{ flex: 1 }}>
    <Column
      spacing={12}
      style={{ height: "100%", paddingHorizontal: 20, width: "100%" }}
    >
      <Spacer flexible />
      <AppText variant="heading" tone="danger">
        {error.name}
      </AppText>
      <AppText>{error.message}</AppText>
      <Button
        label="Try Again"
        onPress={() => {
          void retry();
        }}
      />
      <Spacer flexible />
    </Column>
  </AppHost>
);
