import { Avatar } from "@/components/ui/avatar";
import { initialsOf } from "@/utils/initials";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const AvatarShowcase = () => {
  const { avatarNames } = useCatalogData();

  return (
    <div className="flex flex-col gap-8">
      <VariantGrid>
        {avatarNames.map((name) => (
          <Variant key={name} label={name === "" ? "(missing)" : name}>
            <Avatar initials={initialsOf(name)} size="lg" />
          </Variant>
        ))}
      </VariantGrid>
      <VariantGrid>
        <Variant label="src 404s">
          <Avatar initials="AT" size="lg" src="/does-not-exist/avatar.png" />
        </Variant>
        <Variant label="src 4000x200 panorama">
          <Avatar
            initials="AT"
            size="lg"
            src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4000' height='200'%3E%3Crect width='4000' height='200' fill='%23f59e0b'/%3E%3Ccircle cx='2000' cy='100' r='90' fill='%231e3a8a'/%3E%3C/svg%3E"
          />
        </Variant>
        <Variant label="in a narrow row">
          <div className="flex w-40 items-center gap-2 border p-1">
            <Avatar initials="AW" />
            <span className="text-sm">
              bartholomew.fitzgerald@northwind-industries-holdings.example.com
            </span>
          </div>
        </Variant>
      </VariantGrid>
    </div>
  );
};
