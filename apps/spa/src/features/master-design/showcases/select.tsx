import { Label } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const SelectShowcase = () => {
  const { options } = useCatalogData();

  const longest = options.toSorted((a, b) => b.name.length - a.name.length)[0]
    ?.id;

  return (
    <VariantGrid>
      <Variant label="default">
        <Select className="w-56" defaultValue={longest ?? null}>
          <Label>Fruit</Label>
          <SelectTrigger />
          <SelectContent items={options}>
            {(item) => <SelectItem>{item.name}</SelectItem>}
          </SelectContent>
        </Select>
      </Variant>

      <Variant label="placeholder">
        <Select aria-label="Fruit" className="w-56" placeholder="Pick one…">
          <SelectTrigger />
          <SelectContent items={options}>
            {(item) => <SelectItem>{item.name}</SelectItem>}
          </SelectContent>
        </Select>
      </Variant>

      <Variant label="isDisabled">
        <Select
          aria-label="Fruit"
          className="w-56"
          defaultValue={options[1]?.id ?? null}
          isDisabled
        >
          <SelectTrigger />
          <SelectContent items={options}>
            {(item) => <SelectItem>{item.name}</SelectItem>}
          </SelectContent>
        </Select>
      </Variant>
    </VariantGrid>
  );
};
