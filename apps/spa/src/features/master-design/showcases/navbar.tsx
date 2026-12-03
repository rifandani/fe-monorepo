import {
  Navbar,
  NavbarItem,
  NavbarProvider,
  NavbarSection,
  NavbarSpacer,
  NavbarStart,
} from "@/components/ui/navbar";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const NavbarShowcase = () => {
  const { brand, navItems } = useCatalogData();

  return (
    <VariantGrid>
      <Variant className="w-full max-w-xl" label="default">
        <NavbarProvider className="overflow-hidden rounded-lg border">
          <Navbar>
            <NavbarStart className="text-sm font-semibold">{brand}</NavbarStart>
            <NavbarSection>
              {navItems.map((item, i) => (
                <NavbarItem href="#" isCurrent={i === 0} key={item}>
                  {item}
                </NavbarItem>
              ))}
            </NavbarSection>
            <NavbarSpacer />
          </Navbar>
        </NavbarProvider>
      </Variant>
    </VariantGrid>
  );
};
