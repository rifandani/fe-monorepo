import { useEffect } from "react";
import { AccessibilityInfo } from "react-native";

import type { ToastItem } from "@/utils/toast";

export const useAnnounceToast = ({ title, message }: ToastItem): void => {
  const announcement =
    message === undefined || message === "" ? title : `${title}. ${message}`;

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(announcement);
  }, [announcement]);
};
