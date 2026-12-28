const OVERLAY_CONTENT = new Set([
  "BaseSheet",
  "CommandMenu",
  "Dialog",
  "DrawerContent",
  "ModalContent",
  "SheetContent",
]);

const MODAL_ROOTS = new Set([
  "BaseSheet",
  "CommandMenu",
  "Drawer",
  "DrawerContent",
  "Modal",
  "ModalContent",
  "Sheet",
  "SheetContent",
]);

export const isOverlayContent = (name: string): boolean =>
  OVERLAY_CONTENT.has(name);

export const isModalRoot = (name: string): boolean => MODAL_ROOTS.has(name);
