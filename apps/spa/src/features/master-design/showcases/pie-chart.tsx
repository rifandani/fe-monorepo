import { PieChart } from "@/components/ui/pie-chart";

import { useCatalogData } from "../use-catalog-data";
import { Variant } from "../variant";

export const PieChartShowcase = () => {
  const { shareConfig, shareData } = useCatalogData();

  return (
    <div className="flex w-full flex-col gap-12">
      <Variant className="w-full" label="pie">
        <PieChart
          className="w-full"
          config={shareConfig}
          data={shareData}
          dataKey="value"
          nameKey="name"
        />
      </Variant>

      <Variant className="w-full" label="donut">
        <PieChart
          className="w-full"
          config={shareConfig}
          data={shareData}
          dataKey="value"
          nameKey="name"
          showLabel
          variant="donut"
        />
      </Variant>
    </div>
  );
};
