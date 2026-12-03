import {
  ComboBox,
  ComboBoxContent,
  ComboBoxInput,
  ComboBoxItem,
} from "@/components/ui/combo-box";
import { Label } from "@/components/ui/field";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const ComboBoxShowcase = () => {
  const { options } = useCatalogData();

  return (
    <VariantGrid>
      <Variant label="default">
        <ComboBox className="w-56" defaultValue={options[1]?.id ?? null}>
          <Label>Fruit</Label>
          <ComboBoxInput />
          <ComboBoxContent items={options}>
            {(item) => <ComboBoxItem>{item.name}</ComboBoxItem>}
          </ComboBoxContent>
        </ComboBox>
      </Variant>

      <Variant label="placeholder">
        <ComboBox aria-label="Fruit" className="w-56">
          <ComboBoxInput placeholder="Pick a fruit…" />
          <ComboBoxContent items={options}>
            {(item) => <ComboBoxItem>{item.name}</ComboBoxItem>}
          </ComboBoxContent>
        </ComboBox>
      </Variant>

      <Variant label="isDisabled">
        <ComboBox
          aria-label="Fruit"
          className="w-56"
          defaultValue={options[0]?.id ?? null}
          isDisabled
        >
          <ComboBoxInput />
          <ComboBoxContent items={options}>
            {(item) => <ComboBoxItem>{item.name}</ComboBoxItem>}
          </ComboBoxContent>
        </ComboBox>
      </Variant>
    </VariantGrid>
  );
};
