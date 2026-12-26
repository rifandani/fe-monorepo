import { useNavigate, useSearch } from "@tanstack/react-router";

export const useCatalogFilter = (): [string, (filter: string) => void] => {
  const { filter = "" } = useSearch({ from: "/master-design" });
  const navigate = useNavigate();

  const setFilter = (next: string) => {
    void navigate({
      to: ".",
      search: (prev) => ({ ...prev, filter: next === "" ? undefined : next }),
      replace: true,
      hash: (prev) => prev ?? "",
      hashScrollIntoView: false,
      resetScroll: false,
    });
  };

  return [filter, setFilter];
};
