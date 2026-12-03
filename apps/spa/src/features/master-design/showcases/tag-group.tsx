import { Label } from "@/components/ui/field";
import { Tag, TagGroup, TagList } from "@/components/ui/tag-group";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const TagGroupShowcase = () => {
  const { tags } = useCatalogData();
  const items = tags.map((name) => ({ id: name, name }));

  return (
    <VariantGrid>
      <Variant className="w-72" label="default (288px)">
        <TagGroup className="w-72">
          <Label>Categories</Label>
          <TagList items={items}>{(tag) => <Tag>{tag.name}</Tag>}</TagList>
        </TagGroup>
      </Variant>

      <Variant className="w-72" label="selected">
        <TagGroup
          className="w-72"
          defaultSelectedKeys={tags.slice(0, 1)}
          selectionMode="multiple"
        >
          <Label>Categories</Label>
          <TagList items={items}>{(tag) => <Tag>{tag.name}</Tag>}</TagList>
        </TagGroup>
      </Variant>

      <Variant label="isDisabled">
        <TagGroup>
          <Label>Categories</Label>
          <TagList items={items.slice(0, 2)}>
            {(tag) => <Tag isDisabled={tag.id === tags[0]}>{tag.name}</Tag>}
          </TagList>
        </TagGroup>
      </Variant>
    </VariantGrid>
  );
};
