export type ToastPreset = "default" | "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: number;
  title: string;
  message: string | undefined;
  preset: ToastPreset;
}

export interface ShowToastOptions {
  message?: string;
  preset?: ToastPreset;
  duration?: number;
}

const DEFAULT_DURATION = 3000;

const MAX_VISIBLE = 3;

export const makeToastStore = () => {
  let toasts: readonly ToastItem[] = [];
  let lastId = 0;
  const listeners = new Set<() => void>();
  const timers = new Map<number, ReturnType<typeof setTimeout>>();

  const emit = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const clearTimer = (id: number) => {
    clearTimeout(timers.get(id));
    timers.delete(id);
  };

  const dismiss = (id: number) => {
    clearTimer(id);
    const next = toasts.filter((item) => item.id !== id);

    if (next.length === toasts.length) {
      return;
    }

    toasts = next;
    emit();
  };

  const show = (
    title: string,
    {
      message,
      preset = "default",
      duration = DEFAULT_DURATION,
    }: ShowToastOptions = {}
  ) => {
    lastId += 1;
    const id = lastId;
    const all = [...toasts, { id, message, preset, title }];
    const dropped = all.slice(0, -MAX_VISIBLE);

    for (const item of dropped) {
      clearTimer(item.id);
    }

    toasts = all.slice(-MAX_VISIBLE);
    timers.set(
      id,
      setTimeout(() => {
        dismiss(id);
      }, duration)
    );
    emit();

    return id;
  };

  return {
    dismiss,
    getSnapshot: () => toasts,
    show,
    subscribe: (listener: () => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
};

export const toast = makeToastStore();
