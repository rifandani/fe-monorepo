import { Button } from "@/components/ui/button";
import { Menu, MenuItem, MenuTrigger } from "@/components/ui/menu";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const MenuShowcase = () => {
  const { menuItems } = useCatalogData();
  const items = menuItems.map((name, i) => ({ id: `${i}`, name }));

  return (
    <VariantGrid>
      <Variant label="default">
        <MenuTrigger>
          <Button intent="outline">Open</Button>

          <Menu aria-label="Actions" items={items}>
            {(item) => <MenuItem>{item.name}</MenuItem>}
          </Menu>
        </MenuTrigger>
      </Variant>
    </VariantGrid>
  );
};
