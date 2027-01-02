---
name: bump-ui
description: Bump IntentUI via spa shadcn add, adapt, green the gates, hand off to commit + /release.
disable-model-invocation: true
---

# Bump UI

Leading word: **bump**. Universe is root `bump:ui` (`shadcn add @intentui/all -o -c apps/spa`).

## 1. Apply

`bun bump:ui`.

**Done when:** spa `src/components/ui` shows the IntentUI overwrite (git dirty under that tree).

## 2. Adapt (spa)

Apply every rule below to every touched spa UI file (and toast/globals where named). Exhaustive — skip none that match.

- Keep `'use client'` on components/hooks that had it or that the generator emitted client-only.
- Merge new toast/Toaster props into `apps/spa/src/providers/toast/provider.tsx`; delete generated `apps/spa/src/components/ui/toast.tsx` if present.
- Import `react-stately` (not `@react-stately/color`).
- Import `react-aria` (not `@react-aria/i18n`).
- Import icons from `react-icons/hi2` (not `@heroicons/react`); map Heroicon names to `Hi*` exports to match already-adapted UI files.
- Use `@reactuses/core` if possible instead of creating new custom hooks
- Copy chart `className` tokens from `chart.tsx` into `apps/spa/src/styles/globals.css`.
- In `ChartLegendContent` (`chart.tsx`), delete `aria-label="Legend Item"`, which hides the series name from screen readers. Use `{...(!itemConfig?.label && { "aria-label": key })}`.
- Keep these accessibility and behavior fixes in upstream UI files: `modal.tsx` renders React Aria `Dialog` directly (not `./dialog`'s overlay), `pagination.tsx` sets `aria-label="Previous page"` on `PaginationPrevious`, `select.tsx` spreads `SelectTrigger` props onto `Button`, `sidebar.tsx` applies `bg-(--sidebar-current-background)` on current `SidebarTree` items, `snippet.tsx` copies `preRef.current?.textContent`, and `table.tsx` omits `aria-hidden` on the empty-state outer container.
- React 19 context: render `<SomeContext value={…}>` (not `SomeContext.Provider`).
- Hoist every regex to module scope (stable reference outside components/hooks).
- Keep `exactOptionalPropertyTypes` green (it is on repo-wide). In a props or context type that this folder owns, write optional fields as `?: T | undefined` (for example `ref?: React.Ref<HTMLButtonElement> | undefined`). For a prop that goes to React Aria or Recharts, leave out the key when the value is `undefined`: `{...(value !== undefined && { prop: value })}`, not `prop={cond ? x : undefined}`. When an interface extends both a primitive's props and `VariantProps`, `Omit` the shared key from `VariantProps`.

**Done when:** every rule is checked against every matching spa file; toast merge + chart CSS done; generated `toast.tsx` gone.

## 3. Gates

Loop until all green, in parallel/subagent:

1. `bun run check:pr` (all the checks of CI that need no browser)
2. `bun spa build`

**Done when:** all commands pass.

## 4. Hand off

Report: IntentUI release/version if known, adapt edits, any skipped generator noise.

Leave the diff uncommitted. Tell the user the next step is: **check the report → commit → `/release`**.

**Done when:** that report is delivered and that next-step line is spoken.
