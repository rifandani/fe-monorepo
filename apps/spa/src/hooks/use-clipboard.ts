"use client";

import { useTimeoutFn } from "@reactuses/core";
import { canWriteToClipboard } from "@workspace/core/utils/dom";
import { useState } from "react";

const COPIED_RESET_MS = 2000;

export const useClipboard = () => {
  const [copied, setCopied] = useState(false);

  const [, startResetTimer, stopResetTimer] = useTimeoutFn(
    () => {
      setCopied(false);
    },
    COPIED_RESET_MS,
    { immediate: false }
  );

  const copy = async (value: string) => {
    if (!canWriteToClipboard()) {
      stopResetTimer();
      setCopied(false);

      return false;
    }

    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      startResetTimer();

      return true;
    } catch {
      stopResetTimer();
      setCopied(false);

      return false;
    }
  };

  return { copied, copy };
};
