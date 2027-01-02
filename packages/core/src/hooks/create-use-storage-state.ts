import { useMemoizedFn } from "@workspace/core/hooks/use-memoized-fn";
import { useUpdateEffect } from "@workspace/core/hooks/use-update-effect";
import { logger } from "@workspace/core/utils/logger";
import { isFunction } from "radashi";
import { useRef, useState } from "react";

export type SetState<S> = S | ((prevState?: S) => S);

export interface Options<T> {
  defaultValue?: T | (() => T);
  serializer?: (value: T) => string;
  deserializer: (value: string) => T;
  onError?: (error: Error) => void;
}

const toError = (cause: unknown) =>
  cause instanceof Error ? cause : new Error(String(cause));

const logError = (error: Error) => {
  logger.error("Storage state failed", error);
};

const serialize = <T>(value: T, options: Options<T>) => {
  if (options.serializer) {
    return options.serializer(value);
  }

  return JSON.stringify(value);
};

const resolveDefaultValue = <T>(options: Options<T>) => {
  if (isFunction(options.defaultValue)) {
    return options.defaultValue();
  }

  return options.defaultValue;
};

const hasStoredValue = (value: string | null | undefined): value is string =>
  Boolean(value);

const readStoredValue = <T>(
  storage: Storage | undefined,
  key: string,
  options: Options<T>,
  onError: (error: Error) => void
) => {
  try {
    const raw = storage?.getItem(key);

    if (hasStoredValue(raw)) {
      return options.deserializer(raw);
    }
  } catch (error) {
    onError(toError(error));
  }

  return resolveDefaultValue(options);
};

export const createUseStorageState = (
  getStorage: () => Storage | undefined
) => {
  const useStorageState = <T>(key: string, options: Options<T>) => {
    let storage: Storage | undefined;
    const { onError = logError } = options;

    try {
      storage = getStorage();
    } catch (error) {
      onError(toError(error));
    }

    const getStoredValue = () =>
      readStoredValue(storage, key, options, onError);

    const [state, setState] = useState(getStoredValue);
    const latestRef = useRef(state);

    const commit = (next: T | undefined) => {
      latestRef.current = next;
      setState(next);
    };

    useUpdateEffect(() => {
      commit(getStoredValue());
    }, [key]);

    const updateState = (value?: SetState<T>) => {
      const currentState = isFunction(value) ? value(latestRef.current) : value;

      commit(currentState);

      try {
        if (currentState === undefined) {
          storage?.removeItem(key);
        } else {
          storage?.setItem(key, serialize(currentState, options));
        }
      } catch (error) {
        onError(toError(error));
      }
    };

    return [state, useMemoizedFn(updateState)] as const;
  };

  return useStorageState;
};
