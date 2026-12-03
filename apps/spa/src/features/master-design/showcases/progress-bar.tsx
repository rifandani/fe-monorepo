import {
  ProgressBar,
  ProgressBarHeader,
  ProgressBarTrack,
  ProgressBarValue,
} from "@/components/ui/progress-bar";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const ProgressBarShowcase = () => {
  const { progressLabel, progressValue } = useCatalogData();

  return (
    <VariantGrid>
      <Variant className="w-56" label={`value ${progressValue}`}>
        <ProgressBar aria-label="Upload" className="w-56" value={progressValue}>
          <ProgressBarHeader>
            <span>{progressLabel}</span>
            <ProgressBarValue />
          </ProgressBarHeader>
          <ProgressBarTrack />
        </ProgressBar>
      </Variant>
    </VariantGrid>
  );
};
