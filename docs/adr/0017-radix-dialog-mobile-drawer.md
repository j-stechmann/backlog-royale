# 0017. Radix Dialog for the mobile controls drawer

**Status:** Superseded by 0019 (breakpoint clause only)
**Date:** 2026-12-28
**Superseded by:** [0019 — Desktop header breakpoint at `lg`](0019-desktop-header-breakpoint-lg.md) (only the `sm` breakpoint clause is superseded; the Radix Dialog drawer decision remains in force)

## Context

Below the `sm` breakpoint the header controls collapse into a burger menu. That menu was a hand-rolled absolutely positioned dropdown: it closed on outside pointer-down and Escape, but did not trap focus, lock background scrolling, mark itself as a modal dialog, or handle viewport safe areas. On narrow phones the 224px dropdown also packed the AFK/Dealer toggles, connection pill, theme control, and invite action into one cramped stack.

The codebase has no general UI component library. The app deliberately has no router and no state-management dependency, and its Lighthouse gate scores the static shell, so any added runtime dependency needs to be small, tree-shakeable, and justified.

## Decision

Use **`@radix-ui/react-dialog`** as the headless primitive for the mobile controls drawer (`frontend/src/components/MobileNav.tsx`), styled with the existing semantic Tailwind tokens:

- Radix owns the modal dialog semantics, focus trap, focus restoration to the burger, Escape/overlay dismissal, outside-press handling, and background scroll locking.
- The drawer is a right-side panel mounted only while open (portalled to `document.body`), with full-height layout, internal scrolling, safe-area insets on all edges (the viewport opts into `viewport-fit=cover`; the page shell pads all four insets, the sticky header uses the top inset, and fixed overlays such as toasts and tooltips offset/clamp against the insets), and reduced-motion-aware entry animation.
- Existing header controls are extracted into shared presentational pieces (`ConnectionStatus`, `AfkToggle`, `DealerToggle`, `InviteButton` in `HeaderControls.tsx`) used by both the desktop toolbar and the drawer. Only the drawer wraps handlers to close itself; desktop controls call their callbacks directly.
- The drawer closes if the viewport crosses back to `sm` while open.

## Alternatives

- **Keep the hand-rolled dropdown:** no new dependency, but would require reimplementing focus trapping, inert/background isolation, scroll locking, and focus restoration correctly — exactly the kind of accessibility behavior a tested primitive already provides.
- **Native `<dialog>` + `showModal()`:** zero dependencies, but animations, scroll locking, backdrop styling, and browser edge cases still need manual handling.
- **Vaul:** built on Radix Dialog, but aimed at bottom sheets and drag gestures; unnecessary here.
- **A full component library (MUI, Chakra, etc.):** brings a second design system and a much larger bundle, conflicting with the semantic-token theming approach.

## Consequences

- **Good:** the mobile menu is keyboard/screen-reader accessible with behaviour maintained upstream; desktop and drawer cannot drift because they share the same control components; background scroll is locked while the drawer is open; the existing visual language and themes are preserved.
- **Bad / accepted:** one new runtime dependency and its transitive tree; Lighthouse performance and accessibility gates must stay green, and the drawer's focus/outside-press behaviour is verified through component tests (with jsdom-specific timing allowances).

## References

- `frontend/src/components/MobileNav.tsx`, `HeaderControls.tsx`, `Header.tsx`
- `frontend/src/components/Header.test.tsx`
- [Frontend architecture](../architecture/frontend.md)
