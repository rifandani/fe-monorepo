import { LineChart } from "@/components/ui/line-chart";

import { useCatalogData } from "../use-catalog-data";
import { Variant } from "../variant";

export const LineChartShowcase = () => {
  const { revenueConfig, revenueData } = useCatalogData();

  return (
    <div className="flex w-full flex-col gap-12">
      <Variant className="w-full" label="default">
        <LineChart
          className="w-full"
          config={revenueConfig}
          data={revenueData}
          dataKey="month"
        />
      </Variant>
    </div>
  );
};
