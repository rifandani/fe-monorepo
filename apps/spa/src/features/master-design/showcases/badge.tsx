import { Badge } from "@/components/ui/badge";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

const intents = [
  "primary",
  "secondary",
  "success",
  "info",
  "warning",
  "danger",
  "outline",
] as const;

export const BadgeShowcase = () => {
  const { badgeLabel, users } = useCatalogData();

  return (
    <div className="flex flex-col gap-8">
      <VariantGrid>
        {intents.map((intent) => (
          <Variant key={intent} label={intent}>
            <Badge intent={intent}>{badgeLabel || intent}</Badge>
          </Variant>
        ))}
      </VariantGrid>

      <VariantGrid>
        <Variant label="isCircle">
          <Badge isCircle>{badgeLabel}</Badge>
        </Variant>
        <Variant label="square">
          <Badge isCircle={false}>{badgeLabel}</Badge>
        </Variant>
        <Variant className="w-64" label="next to a name, 256px row">
          <div className="flex w-64 items-center gap-2 border p-2 text-sm">
            <span className="font-medium">{users[0]?.name ?? "—"}</span>
            <Badge intent="warning">{badgeLabel}</Badge>
          </div>
        </Variant>
      </VariantGrid>
    </div>
  );
};
