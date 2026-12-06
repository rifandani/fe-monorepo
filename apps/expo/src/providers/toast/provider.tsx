import type { PropsWithChildren } from "react";

import { ToastViewport } from "@/providers/toast/toast-viewport";

export const AppToastProvider = ({ children }: PropsWithChildren) => (
  <>
    {children}
    <ToastViewport />
  </>
);
