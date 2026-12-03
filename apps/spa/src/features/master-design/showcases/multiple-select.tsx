import { Label } from "@/components/ui/field";
import {
  MultipleSelect,
  MultipleSelectContent,
  MultipleSelectItem,
} from "@/components/ui/multiple-select";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const MultipleSelectShowcase = () => {
  const { options } = useCatalogData();

  return (
    <VariantGrid>
      <Variant label="default">
        <MultipleSelect
          className="w-64"
          defaultValue={options.slice(0, 4).map((o) => o.id)}
        >
          <Label>Fruits</Label>
          <MultipleSelectContent items={options}>
            {(item) => <MultipleSelectItem>{item.name}</MultipleSelectItem>}
          </MultipleSelectContent>
        </MultipleSelect>
      </Variant>

      <Variant label="placeholder">
        <MultipleSelect
          aria-label="Fruits"
          className="w-64"
          placeholder="Pick fruits…"
        >
          <MultipleSelectContent items={options}>
            {(item) => <MultipleSelectItem>{item.name}</MultipleSelectItem>}
          </MultipleSelectContent>
        </MultipleSelect>
      </Variant>

      <Variant label="isDisabled">
        <MultipleSelect
          aria-label="Fruits"
          className="w-64"
          defaultValue={options.slice(1, 2).map((o) => o.id)}
          isDisabled
        >
          <MultipleSelectContent items={options}>
            {(item) => <MultipleSelectItem>{item.name}</MultipleSelectItem>}
          </MultipleSelectContent>
        </MultipleSelect>
      </Variant>
    </VariantGrid>
  );
};
