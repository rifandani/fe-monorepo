import { useMemoizedFn } from "@workspace/core/hooks/use-memoized-fn";
import {
  pushValue,
  travelBackward,
  travelForward,
} from "@workspace/core/utils/history-travel";
import type { History } from "@workspace/core/utils/history-travel";
import { useRef, useState } from "react";

const useHistoryTravel = <T>(initialValue?: T, maxLength = 0) => {
  const [history, setHistory] = useState<History<T | undefined>>({
    future: [],
    past: [],
    present: initialValue,
  });

  const { present, past, future } = history;
  const initialValueRef = useRef(initialValue);

  const go = (step: number) => {
    if (step === 0) {
      return;
    }

    const travel = step > 0 ? travelForward : travelBackward;
    setHistory((prev) => travel(prev, step));
  };

  const updateValue = (val: T | undefined) => {
    setHistory((prev) => pushValue(prev, val, maxLength));
  };

  const reset = (...params: [] | [initial: T | undefined]) => {
    const [_initial] = params.length > 0 ? params : [initialValueRef.current];
    initialValueRef.current = _initial;
    setHistory({
      future: [],
      past: [],
      present: _initial,
    });
  };

  return {
    back: useMemoizedFn(() => {
      go(-1);
    }),
    backLength: past.length,
    forward: useMemoizedFn(() => {
      go(1);
    }),
    forwardLength: future.length,
    go: useMemoizedFn(go),
    reset: useMemoizedFn(reset),
    setValue: useMemoizedFn(updateValue),
    value: present,
  };
};

export default useHistoryTravel;
