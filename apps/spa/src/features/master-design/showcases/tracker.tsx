import { Tracker } from "@/components/ui/tracker";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const TrackerShowcase = () => {
  const { tracker } = useCatalogData();

  return (
    <VariantGrid>
      <Variant className="w-72" label="status">
        <Tracker className="w-72" data={tracker} />
      </Variant>
    </VariantGrid>
  );
};
