import {
  Meter,
  MeterHeader,
  MeterTrack,
  MeterValue,
} from "@/components/ui/meter";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const MeterShowcase = () => {
  const { meterValue } = useCatalogData();

  return (
    <VariantGrid>
      <Variant className="w-56" label={`value ${meterValue}`}>
        <Meter aria-label="Storage" className="w-56" value={meterValue}>
          <MeterHeader>
            <span>Storage</span>
            <MeterValue />
          </MeterHeader>
          <MeterTrack />
        </Meter>
      </Variant>
    </VariantGrid>
  );
};
