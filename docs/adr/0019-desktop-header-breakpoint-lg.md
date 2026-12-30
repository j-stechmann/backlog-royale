# 0019. Desktop header breakpoint at `lg`

**Status:** Proposed
**Date:** 2026-12-30
**Supersedes:** [0017 — Radix Dialog for the mobile controls drawer](0017-radix-dialog-mobile-drawer.md) (breakpoint clause only; the Radix Dialog drawer decision remains in force)

## Context

ADR 0017 placed the desktop toolbar / mobile drawer split at Tailwind's `sm` breakpoint (40rem). The tutorial adds a **How to play** control to the desktop toolbar and a longer **Skip and return to room** label in tour mode. Around 640–850px viewports the widened toolbar no longer fits beside the brand and room indicator and overlaps the brand row. The tutorial also uses the same breakpoint for its desktop side-guide / mobile bottom-panel layout, so its narrow layout must match wherever the header switches to the drawer.

## Decision

Move the header toolbar / mobile drawer split and the tutorial's desktop layout to Tailwind's `lg` breakpoint (64rem):

- `Header` uses `hidden lg:flex` for the desktop toolbar and `lg:hidden` for the mobile drawer wrapper.
- `DESKTOP_MEDIA_QUERY` in `frontend/src/constants.ts` is `(min-width: 64rem)`, kept in sync with the `lg` token in `frontend/src/index.css`, so `useIsDesktop` and `MobileNav`'s viewport-crossing close listener agree with the CSS breakpoint.
- Below `lg`, the header controls (including **How to play** and, in the tour, **Skip tour**) live in the shared mobile drawer; the drawer still closes when the viewport crosses to `lg` while open.

This supersedes only the breakpoint clause of [ADR 0017](0017-radix-dialog-mobile-drawer.md); the Radix Dialog drawer, shared `HeaderControls`, safe-area handling, and other decisions in ADR 0017 remain unchanged.

## Alternatives

- **Keep `sm` and hide the Help button below `lg`:** avoids the breakpoint change but makes the tutorial entry point disappear on tablets and keeps the tutorial's longer return label crowded in the toolbar.
- **Keep `sm` and shrink/truncate the toolbar controls:** preserves the earlier split but creates cramped labels and inconsistent truncation at common tablet widths.
- **Introduce a separate tutorial-only breakpoint:** would let the tutorial and live header disagree about where the drawer exists, duplicating layout logic.

## Consequences

- **Good:** the header brand and controls no longer collide at 640–1023px; the live header, mobile drawer, and tutorial layout all share the same `lg` breakpoint and media query.
- **Bad / accepted:** tablet-width viewports (640–1023px) now use the burger drawer instead of the inline desktop toolbar, adding one click for room controls at those widths. Tests that assert the media query or breakpoint classes use `lg` / `64rem`.

## References

- [ADR 0017 — Radix Dialog for the mobile controls drawer](0017-radix-dialog-mobile-drawer.md)
- [ADR 0018 — Client-side practice-table tutorial](0018-client-side-practice-table-tutorial.md)
- `frontend/src/components/Header.tsx`, `MobileNav.tsx`, `TutorialDialog.tsx`, `frontend/src/hooks/useIsDesktop.ts`, `frontend/src/constants.ts`, `frontend/src/index.css`
- [Frontend architecture](../architecture/frontend.md)
