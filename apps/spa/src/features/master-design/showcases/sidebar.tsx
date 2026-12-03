import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  SidebarLabel,
  SidebarProvider,
  SidebarSection,
} from "@/components/ui/sidebar";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const SidebarShowcase = () => {
  const { brand, navItems } = useCatalogData();

  return (
    <VariantGrid>
      <Variant className="w-full max-w-xl" label="defaultOpen">
        <SidebarProvider
          className="h-64 overflow-hidden rounded-lg border"
          defaultOpen
        >
          <Sidebar collapsible="none">
            <SidebarHeader className="text-sm font-semibold">
              {brand}
            </SidebarHeader>
            <SidebarContent>
              <SidebarSection label="Nav">
                {navItems.map((item, i) => (
                  <SidebarItem href="#" isCurrent={i === 0} key={item}>
                    <SidebarLabel>{item}</SidebarLabel>
                  </SidebarItem>
                ))}
              </SidebarSection>
            </SidebarContent>
          </Sidebar>
          <SidebarInset>
            <div className="text-muted-foreground p-4 text-sm">
              Inset content
            </div>
          </SidebarInset>
        </SidebarProvider>
      </Variant>
    </VariantGrid>
  );
};
