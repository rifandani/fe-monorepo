import { useMount } from "@reactuses/core";
import { useState } from "react";

import { ThemeToggle } from "@/components/theme-toggle";
import { SearchField, SearchInput } from "@/components/ui/search-field";
import { useScrollSpy } from "@/hooks/use-scroll-spy";

import { CatalogNav } from "./catalog-nav";
import { DatasetToggle } from "./dataset-toggle";
import { categories, entryIds } from "./registry";

export const MasterDesignCatalog = () => {
  const [filter, setFilter] = useState("");
  const { activeId, scrollTo } = useScrollSpy(entryIds);

  useMount(() => {
    const hash = window.location.hash.slice(1);

    if (hash && entryIds.includes(hash)) {
      requestAnimationFrame(() => {
        scrollTo(hash);
      });
    }
  });

  return (
    <div className="bg-background text-foreground flex min-h-svh w-full">
      <aside className="bg-sidebar sticky top-0 hidden h-svh w-64 shrink-0 border-r md:block">
        <CatalogNav activeId={activeId} filter={filter} onNavigate={scrollTo} />
      </aside>

      <main className="min-w-0 flex-1">
        <header className="bg-background/80 sticky top-0 z-20 flex items-center gap-4 border-b px-6 py-3 backdrop-blur">
          <div>
            <h1 className="text-lg font-semibold">Component Catalog</h1>
            <p className="text-muted-foreground text-xs">
              {entryIds.length} components · dev only
            </p>
          </div>
          <div className="ml-auto flex min-w-0 items-center gap-3">
            <SearchField
              aria-label="Filter components"
              className="w-full max-w-56 min-w-0"
              onChange={setFilter}
              value={filter}
            >
              <SearchInput placeholder="Filter components…" />
            </SearchField>
            <ThemeToggle />
          </div>
        </header>

        <div className="mx-auto flex max-w-7xl flex-col gap-16 px-6 py-10">
          {categories.map((category) => (
            <section key={category.id}>
              <h2 className="text-muted-foreground mb-6 border-b pb-2 text-sm font-semibold tracking-wide uppercase">
                {category.name}
              </h2>
              <div className="flex flex-col gap-12">
                {category.entries.map((entry) => (
                  <section
                    className="scroll-mt-24"
                    data-md-section
                    id={entry.id}
                    key={entry.id}
                  >
                    <h3 className="mb-4 text-xl font-semibold">{entry.name}</h3>
                    <entry.Showcase />
                  </section>
                ))}
              </div>
            </section>
          ))}
          <div aria-hidden className="h-[50vh]" />
        </div>
      </main>
      {import.meta.env.DEV ? <DatasetToggle /> : null}
    </div>
  );
};
