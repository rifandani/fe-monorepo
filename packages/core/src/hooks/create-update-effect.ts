import type { useEffect, useLayoutEffect } from "react";
import { useRef } from "react";

type EffectHookType = typeof useEffect | typeof useLayoutEffect;

export const createUpdateEffect: (hook: EffectHookType) => EffectHookType =
  (hook) => (effect, deps) => {
    const isMountedRef = useRef(false);

    hook(
      () => () => {
        isMountedRef.current = false;
      },
      []
    );

    hook(() => {
      const isMounted = isMountedRef.current;
      isMountedRef.current = true;

      return isMounted ? effect() : undefined;
    }, deps);
  };
