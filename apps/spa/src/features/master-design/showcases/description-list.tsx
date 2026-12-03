import {
  DescriptionDetails,
  DescriptionList,
  DescriptionTerm,
} from "@/components/ui/description-list";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const DescriptionListShowcase = () => {
  const { profile, users } = useCatalogData();

  return (
    <VariantGrid>
      <Variant className="w-full max-w-md" label="default">
        <DescriptionList>
          <DescriptionTerm>Name</DescriptionTerm>
          <DescriptionDetails>{profile.name}</DescriptionDetails>
          <DescriptionTerm>Email</DescriptionTerm>
          <DescriptionDetails>{users[0]?.email}</DescriptionDetails>
          <DescriptionTerm>Role</DescriptionTerm>
          <DescriptionDetails>{profile.role}</DescriptionDetails>
          <DescriptionTerm>Status</DescriptionTerm>
          <DescriptionDetails>{profile.status}</DescriptionDetails>
        </DescriptionList>
      </Variant>
    </VariantGrid>
  );
};
