import { BarChart } from "@/components/ui/bar-chart";

import { useCatalogData } from "../use-catalog-data";
import { Variant } from "../variant";

export const BarChartShowcase = () => {
  const { revenueConfig, revenueData } = useCatalogData();

  return (
    <div className="flex w-full flex-col gap-12">
      <Variant className="w-full" label="default">
        <BarChart
          className="w-full"
          config={revenueConfig}
          data={revenueData}
          dataKey="month"
        />
      </Variant>

      <Variant className="w-full" label="vertical">
        <BarChart
          className="w-full"
          config={revenueConfig}
          data={revenueData}
          dataKey="month"
          layout="vertical"
        />
      </Variant>
    </div>
  );
};
