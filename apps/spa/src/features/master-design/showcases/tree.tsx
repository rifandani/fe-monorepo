import { Tree, TreeContent, TreeItem } from "@/components/ui/tree";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const TreeShowcase = () => {
  const { treeFolder, treeFile } = useCatalogData();

  return (
    <VariantGrid>
      <Variant label="nested">
        <Tree
          aria-label="Files"
          className="w-64 rounded-lg border p-1"
          defaultExpandedKeys={["docs"]}
        >
          <TreeItem id="docs" textValue={treeFolder}>
            <TreeContent>{treeFolder}</TreeContent>
            <TreeItem id="report" textValue={treeFile}>
              <TreeContent>{treeFile}</TreeContent>
            </TreeItem>
          </TreeItem>
        </Tree>
      </Variant>
    </VariantGrid>
  );
};
