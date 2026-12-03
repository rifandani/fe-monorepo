import { Breadcrumbs, BreadcrumbsItem } from "@/components/ui/breadcrumbs";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const BreadcrumbsShowcase = () => {
  const { crumbs } = useCatalogData();

  return (
    <VariantGrid>
      <Variant className="w-full max-w-md" label="default (448px)">
        <Breadcrumbs>
          {crumbs.map((crumb) => (
            <BreadcrumbsItem
              key={crumb.label}
              {...(crumb.href !== undefined && { href: crumb.href })}
            >
              {crumb.label}
            </BreadcrumbsItem>
          ))}
        </Breadcrumbs>
      </Variant>
    </VariantGrid>
  );
};
