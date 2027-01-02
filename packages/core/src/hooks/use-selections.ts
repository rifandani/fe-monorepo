import { useMemoizedFn } from "@workspace/core/hooks/use-memoized-fn";
import { useState } from "react";

const withItems = <T>(selected: readonly T[], items: readonly T[]) => [
  ...new Set([...selected, ...items]),
];

const withoutItems = <T>(selected: readonly T[], items: readonly T[]) => {
  const removed = new Set(items);

  return selected.filter((item) => !removed.has(item));
};

const toggleItems = <T>(selected: readonly T[], items: readonly T[]) => {
  const selectedSet = new Set(selected);

  return items.every((item) => selectedSet.has(item))
    ? withoutItems(selected, items)
    : withItems(selected, items);
};

export const useSelections = <T>(items: T[], defaultSelected: T[] = []) => {
  const [selected, setSelected] = useState<T[]>(defaultSelected);
  const selectedSet = new Set(selected);

  const isSelected = (item: T) => selectedSet.has(item);

  const select = (item: T) => {
    setSelected((prev) => withItems(prev, [item]));
  };

  const unSelect = (item: T) => {
    setSelected((prev) => withoutItems(prev, [item]));
  };

  const toggle = (item: T) => {
    setSelected((prev) => toggleItems(prev, [item]));
  };

  const selectAll = () => {
    setSelected((prev) => withItems(prev, items));
  };

  const unSelectAll = () => {
    setSelected((prev) => withoutItems(prev, items));
  };

  const noneSelected = items.every((o) => !selectedSet.has(o));
  const allSelected = items.every((o) => selectedSet.has(o)) && !noneSelected;
  const partiallySelected = !noneSelected && !allSelected;

  const toggleAll = () => {
    setSelected((prev) => toggleItems(prev, items));
  };

  return {
    allSelected,
    isSelected,
    noneSelected,
    partiallySelected,
    select: useMemoizedFn(select),
    selectAll: useMemoizedFn(selectAll),
    selected,
    setSelected,
    toggle: useMemoizedFn(toggle),
    toggleAll: useMemoizedFn(toggleAll),
    unSelect: useMemoizedFn(unSelect),
    unSelectAll: useMemoizedFn(unSelectAll),
  } as const;
};
