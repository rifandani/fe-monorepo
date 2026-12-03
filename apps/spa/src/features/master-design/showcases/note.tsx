import { Note } from "@/components/ui/note";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

const intents = ["default", "info", "warning", "danger", "success"] as const;

export const NoteShowcase = () => {
  const { noteText } = useCatalogData();

  return (
    <VariantGrid>
      {intents.map((intent) => (
        <Variant className="w-64" key={intent} label={intent}>
          <Note intent={intent}>
            {noteText === "note" ? `${intent} note` : noteText}
          </Note>
        </Variant>
      ))}
    </VariantGrid>
  );
};
