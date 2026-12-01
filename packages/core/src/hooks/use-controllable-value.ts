import { useMemoizedFn } from "@workspace/core/hooks/use-memoized-fn";
import { useUpdate } from "@workspace/core/hooks/use-update";
import { isFunction } from "radashi";
import type { SetStateAction } from "react";
import { useMemo, useRef } from "react";

interface Options<
  T,
  V extends string = "value",
  D extends string = "defaultValue",
  C extends string = "onChange",
> {
  defaultValue?: T;
  defaultValuePropName?: D;
  valuePropName?: V;
  trigger?: C;
}

type TriggerFn<T> = (value: T, ...args: unknown[]) => void;

type NonInferredKey<N> = N extends string ? N : never;

type ControllableProps<
  T,
  V extends string = "value",
  D extends string = "defaultValue",
  C extends string = "onChange",
> = { [K in NonInferredKey<V>]?: T } & { [K in NonInferredKey<D>]?: T } & {
  [K in NonInferredKey<C>]?: TriggerFn<T>;
};

type ValueAt<P, K extends string> = P extends { [Q in K]?: infer X }
  ? Exclude<X, undefined>
  : never;

type StandardProps<T> = ControllableProps<T> & {
  value: T;
  onChange: (val: T) => void;
};

type Updater<T> = T | ((prevState: T | undefined) => T);

const readProp = <K extends string, X>(
  props: { [P in K]?: X },
  key: K
): X | undefined => props[key];

interface PropNames<V extends string, D extends string, C extends string> {
  defaultValuePropName: D | "defaultValue";
  trigger: C | "onChange";
  valuePropName: V | "value";
}

const resolvePropNames = <V extends string, D extends string, C extends string>(
  options: Options<unknown, V, D, C>
): PropNames<V, D, C> => ({
  defaultValuePropName: options.defaultValuePropName ?? "defaultValue",
  trigger: options.trigger ?? "onChange",
  valuePropName: options.valuePropName ?? "value",
});

// oxlint-disable-next-line typescript/no-explicit-any -- TS overloads
export function useControllableValue<T = any>(
  props: StandardProps<T>
): readonly [T, (v: SetStateAction<T>) => void];
export function useControllableValue<
  P extends object,
  V extends string = "value",
  D extends string = "defaultValue",
  C extends string = "onChange",
  T = ValueAt<P, V | D>,
>(
  props?: P & ControllableProps<T, V, D, C>,
  options?: Options<T, V, D, C>
): readonly [T | undefined, (v: Updater<T>, ...args: unknown[]) => void];
export function useControllableValue<
  T,
  V extends string,
  D extends string,
  C extends string,
>(
  props: ControllableProps<
    T,
    V | "value",
    D | "defaultValue",
    C | "onChange"
  > = {},
  options: Options<T, V, D, C> = {}
) {
  const { defaultValue } = options;

  const { defaultValuePropName, trigger, valuePropName } =
    resolvePropNames(options);

  const value = readProp<V | "value", T>(props, valuePropName);
  const isControlled = Object.hasOwn(props, valuePropName);

  const initialValue = useMemo(() => {
    if (isControlled) {
      return value;
    }

    if (Object.hasOwn(props, defaultValuePropName)) {
      return readProp<D | "defaultValue", T>(props, defaultValuePropName);
    }

    return defaultValue;
    // oxlint-disable-next-line react-hooks/exhaustive-deps, react/memo-dependencies -- the initial value is read once, on mount
  }, []);

  const stateRef = useRef(initialValue);

  if (isControlled) {
    // oxlint-disable-next-line react/refs, react-doctor/no-ref-current-in-render -- a controlled value mirrors the prop into the ref on each render, so setState reads the newest value
    stateRef.current = value;
  }

  const update = useUpdate();

  const setState = (v: Updater<T>, ...args: unknown[]) => {
    const r = isFunction(v) ? v(stateRef.current) : v;

    if (!isControlled) {
      stateRef.current = r;
      update();
    }

    const onChange = readProp<C | "onChange", TriggerFn<T>>(props, trigger);

    if (isFunction(onChange)) {
      onChange(r, ...args);
    }
  };

  // oxlint-disable-next-line react/refs -- the ref holds the current state; useUpdate redraws after each uncontrolled write
  return [stateRef.current, useMemoizedFn(setState)] as const;
}
