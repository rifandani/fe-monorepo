import { cn } from "cn";
import type { MouseEvent } from "react";

import { categories } from "./registry";
import type { Category, ComponentEntry } from "./types";

interface CatalogNavProps {
  activeId: string | null;
  filter: string;
  onNavigate: (_sectionId: string) => void;
}

const FOLLOW_MARGIN_PX = 56;

const visibleCategories = (needle: string): Category[] =>
  categories.flatMap((category) => {
    const entries = needle
      ? category.entries.filter((entry) =>
          entry.name.toLowerCase().includes(needle)
        )
      : category.entries;

    return entries.length === 0 ? [] : [{ ...category, entries }];
  });

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const isPlainClick = (event: MouseEvent) =>
  event.button === 0 &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey &&
  !event.altKey;

const followActiveLink = (link: HTMLAnchorElement | null) => {
  const scroller = link?.closest("nav");

  if (!link || !scroller) {
    return;
  }

  const box = scroller.getBoundingClientRect();
  const { top, bottom } = link.getBoundingClientRect();

  const isInView =
    top >= box.top + FOLLOW_MARGIN_PX &&
    bottom <= box.bottom - FOLLOW_MARGIN_PX;

  if (isInView) {
    return;
  }

  scroller.scrollTo({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    top: scroller.scrollTop + (top - box.top) - box.height / 3,
  });
};

const CatalogNavLink = ({
  entry,
  isActive,
  onNavigate,
}: {
  entry: ComponentEntry;
  isActive: boolean;
  onNavigate: (_sectionId: string) => void;
}) => (
  <li>
    <a
      aria-current={isActive ? "location" : undefined}
      ref={isActive ? followActiveLink : undefined}
      className={cn(
        "block truncate rounded-lg px-3 py-1.5 text-sm transition-colors duration-150",
        "text-muted-foreground hover:text-foreground",
        "focus-visible:inset-ring-ring/70 outline-hidden focus-visible:inset-ring-2 forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-[Highlight]",
        isActive &&
          "bg-primary-subtle text-primary-subtle-foreground hover:text-primary-subtle-foreground"
      )}
      href={`#${entry.id}`}
      onClick={(event) => {
        if (!isPlainClick(event)) {
          return;
        }

        event.preventDefault();
        onNavigate(entry.id);
      }}
    >
      {entry.name}
    </a>
  </li>
);

const CatalogNavGroup = ({
  activeId,
  category,
  onNavigate,
}: {
  activeId: string | null;
  category: Category;
  onNavigate: (_sectionId: string) => void;
}) => {
  const labelId = `catalog-nav-${category.id}`;
  const isCurrent = category.entries.some((entry) => entry.id === activeId);

  return (
    <div>
      <div
        className={cn(
          "bg-sidebar sticky top-0 z-10 truncate px-3 pt-5 pb-2 text-sm font-semibold transition-colors duration-150",
          isCurrent ? "text-foreground" : "text-muted-foreground"
        )}
        id={labelId}
      >
        {category.name}
      </div>
      <ul aria-labelledby={labelId}>
        {category.entries.map((entry) => (
          <CatalogNavLink
            entry={entry}
            isActive={entry.id === activeId}
            key={entry.id}
            onNavigate={onNavigate}
          />
        ))}
      </ul>
    </div>
  );
};

export const CatalogNav = ({
  activeId,
  filter,
  onNavigate,
}: CatalogNavProps) => {
  const query = filter.trim().toLowerCase();
  const visible = visibleCategories(query);

  return (
    <nav
      aria-label="Components"
      className="h-full overflow-y-auto overscroll-contain px-3 pb-6"
    >
      {visible.length === 0 ? (
        <p className="text-muted-foreground px-3 pt-5 text-sm">
          No components match “{filter.trim()}”.
        </p>
      ) : (
        visible.map((category) => (
          <CatalogNavGroup
            activeId={activeId}
            category={category}
            key={category.id}
            onNavigate={onNavigate}
          />
        ))
      )}
    </nav>
  );
};
