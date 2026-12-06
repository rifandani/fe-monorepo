import { BottomSheet, Column } from "@expo/ui";
import type { ReactNode } from "react";

import { AppHost } from "@/components/app-host";

export interface BaseSheetProps {
  isPresented: boolean;
  onDismiss: () => void;
  children: ReactNode;
}

export const BaseSheet = ({
  isPresented,
  onDismiss,
  children,
}: BaseSheetProps) => (
  <AppHost style={{ position: "absolute" }} pointerEvents="none">
    <BottomSheet isPresented={isPresented} onDismiss={onDismiss}>
      <Column spacing={4}>{children}</Column>
    </BottomSheet>
  </AppHost>
);
