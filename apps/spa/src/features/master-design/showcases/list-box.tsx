import { ListBox, ListBoxItem } from "@/components/ui/list-box";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const ListBoxShowcase = () => {
  const { options } = useCatalogData();

  return (
    <VariantGrid>
      <Variant label="single">
        <ListBox
          aria-label="Fruit"
          className="w-56 border"
          defaultSelectedKeys={options.slice(0, 1).map((o) => o.id)}
          items={options}
          selectionMode="single"
        >
          {(item) => <ListBoxItem>{item.name}</ListBoxItem>}
        </ListBox>
      </Variant>
    </VariantGrid>
  );
};
