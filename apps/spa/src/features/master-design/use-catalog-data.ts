import { useNavigate, useSearch } from "@tanstack/react-router";

import type { DatasetMode } from "./dataset-modes";
import type { CatalogData } from "./datasets";
import { datasets, isDatasetMode } from "./datasets";

export const useDatasetMode = (): [
  DatasetMode,
  (mode: DatasetMode) => void,
] => {
  const search: { data?: unknown } = useSearch({ strict: false });
  const navigate = useNavigate();

  const mode =
    import.meta.env.DEV && isDatasetMode(search.data) ? search.data : "demo";

  const setMode = (next: DatasetMode) => {
    void navigate({
      to: ".",
      search: (prev) => ({
        ...prev,
        data: next === "demo" ? undefined : next,
      }),
      replace: true,
      hash: (prev) => prev ?? "",
    });
  };

  return [mode, setMode];
};

export const useCatalogData = (): CatalogData => {
  const [mode] = useDatasetMode();

  return datasets[mode];
};
