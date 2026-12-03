import {
  Pagination,
  PaginationItem,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

import { useCatalogData } from "../use-catalog-data";
import { Variant, VariantGrid } from "../variant";

export const PaginationShowcase = () => {
  const { pageCount, currentPage } = useCatalogData();

  const pages = [
    currentPage - 1,
    currentPage,
    currentPage + 1,
    pageCount,
  ].filter(
    (page, i, all) => page >= 1 && page <= pageCount && all.indexOf(page) === i
  );

  return (
    <VariantGrid>
      <Variant label={`page ${currentPage} of ${pageCount}`}>
        <Pagination>
          <PaginationList>
            <PaginationPrevious href="#" />
            {pages.map((page) => (
              <PaginationItem
                href="#"
                isCurrent={page === currentPage}
                key={page}
              >
                {page}
              </PaginationItem>
            ))}
            <PaginationNext href="#" />
          </PaginationList>
        </Pagination>
      </Variant>
    </VariantGrid>
  );
};
