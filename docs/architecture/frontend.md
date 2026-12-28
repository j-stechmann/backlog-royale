# Frontend Architecture

The frontend lives in `/frontend`: Vite + TypeScript + React 19 + Tailwind CSS 4. All state lives in custom hooks — there is no state-management library, no router, and no global store.

## File map

```text
src/
├── App.tsx                 orchestration, legal-route switching, role-change toasts
├── main.tsx                entry (StrictMode)
├── index.css               Tailwind v4 + semantic color tokens + animation
├── constants.ts            cards, roles, actions, message types
├── global.d.ts             __APP_VERSION__ declaration
├── hooks/
│   ├── useGameState.ts     app-level state (room, name, join, prevId)
│   ├── useBacklogRoyale.ts WebSocket connection + reconnection
│   ├── useHashRoute.ts     hash-based legal-page routing (#/imprint, #/privacy)
│   ├── useTheme.ts         light/dark/system theme
│   ├── useTutorial.ts      opt-in tutorial open/close state (no storage)
│   └── useIsDesktop.ts     tracks the shared desktop (`sm`) media breakpoint
├── tutorial/
│   ├── steps.tsx           lesson copy, Try-it tasks, fixtures
│   └── practiceRoom.ts     pure local reducer + selectors for the practice table
├── components/
│   ├── JoinView.tsx        room + name form, tour entry point
│   ├── Header.tsx          room ID, desktop control toolbar, mobile drawer trigger
│   ├── HeaderControls.tsx  shared ConnectionStatus, AfkToggle, DealerToggle, HelpButton, InviteButton
│   ├── MobileNav.tsx       Radix Dialog right-side controls drawer below `sm`
│   ├── VotingPanel.tsx     AFK panel | summary | dealer panel | card grid
│   ├── PlayerList.tsx      progress + reveal/next-round controls + rows
│   ├── UserStatus.tsx      per-player glyph, dealer AFK control
│   ├── TutorialDialog.tsx  full-screen guided tutorial modal (guide, steps, practice table)
│   ├── TutorialPractice.tsx real game components wired to the local practice reducer
│   ├── Card.tsx / CardFront.tsx / CardFace.tsx  playing-card UI, unified card face, abstain icon
│   ├── CardBack.tsx        hidden-vote mini card back (SVG chrome + crown)
│   ├── Crown.tsx           shared crown artwork (CrownPaths, full-color and muted)
│   ├── CardGuide.tsx       inline card explanations tooltip
│   ├── Tooltip.tsx         shared tooltip surface + viewport-aware portal layer
│   ├── VoteSummary.tsx     count × card distribution
│   ├── LegalPage.tsx       legal-page wrapper (heading, back link, sections)
│   ├── Imprint.tsx         imprint content (§ 5 DDG)
│   ├── PrivacyPolicy.tsx   privacy policy content
│   ├── Footer.tsx          version label + imprint/privacy links (new tab)
│   ├── ThemeToggle.tsx     shared light/dark/system segmented control
│   └── Logo.tsx            SVG card + crown
├── utils/theme.ts          vote-band color mapping
└── test/setup.ts           jest-dom
```

## Hooks

### `useGameState` — application state

- Reads the room ID from the URL and name/ID from `localStorage` at startup; `isJoined` is true when the URL carries a room and a saved name exists (one-click rejoin).
- `joinRoom(roomID, name)` persists the name, rewrites the URL via `history.pushState` (shareable links, no router) — serializing the URL **without the fragment** so a leftover legal-page hash cannot re-cover the game view ([ADR 0013](../adr/0013-hash-based-legal-pages.md)) — and sets `isJoined`.
- Owns the `prevIdToEvict` lifecycle: set from the current ID on any `joinRoom` call (a room switch or a first-time form-join), cleared when the new connection's `WELCOME` arrives. Sending the shared localStorage ID on *every* connection would make a second tab evict the first — the reason this is a state field and not unconditional ([ADR 0008](../adr/0008-eviction-via-room-channel.md)).
- Derives the round key from the server snapshot (room + instance + round) and scopes the selected vote to it; see [Round identity](#round-identity).

### `useBacklogRoyale` — the WebSocket

- **URL derivation:** `VITE_WS_URL` if set; otherwise `wss/ws://` + host. On `localhost` the default host is `localhost:8080` (backend port) so local Docker Compose works without configuration; elsewhere `window.location.host`, i.e. production assumes a reverse proxy routing `/ws` to the backend (see [Self-hosting](../guides/self-hosting.md)).
- **Message handling:** `STATE` → state snapshot; `WELCOME` → ID callback (stored in `localStorage`, clears `prevIdToEvict`). Everything is strictly typed interfaces (`User`, `RoomState`) mirroring the backend structs.
- **Generation counter (`genRef`):** each socket captures a monotonically increasing generation. Cleanup increments the counter and closes the socket; stale `onopen`, `onmessage`, and `onclose` handlers compare generations and bail, so a superseded socket cannot update state or the assigned ID, flip `connected`, or trigger the reconnect timer. This eliminates spurious reconnects and stale frames when switching rooms and is safe under React 19 StrictMode double-mounting.
- **Reconnect:** fixed 3-second delay, no backoff. Each retry opens a fresh connection with a new server-assigned ID; the stale participant row is removed server-side when the old socket's `unregister` is processed.
- `prevId` is kept in a ref rather than a hook dependency so that receiving a `WELCOME` (which stores a new ID) does not itself retrigger a connection.
- `sendAction(type, payload)` serializes and sends only while the hook is `ready` (socket `OPEN`, this connection welcomed, and its first `STATE` received), so an action based on a stale participant identity or a retained snapshot from a previous connection or room never reaches the server.

### `useTheme` — theming

Three modes (`light` | `dark` | `system`), persisted under `localStorage` key `backlog_royale_theme`; invalid values normalize to `system`. While in system mode the hook subscribes to `prefers-color-scheme` changes; the resolved theme toggles the `.dark` class on `<html>`. An inline pre-paint script in `index.html` applies the class before React mounts to avoid a flash of the wrong theme (deployments with a strict CSP must allow that inline script — see [Configuration](../reference/configuration.md)). The resolved theme is derived state, not an effect, so there is no cascading render.

### `useTutorial` — opt-in tour state

- Holds only `tutorialOpen`; `openTutorial()` opens the full-screen tutorial and `closeTutorial()` closes it.
- The tour **never opens automatically** and stores no first-run flag. `App` wires the join-screen **New here? Take the tour** link and the in-game **How to play** controls (header toolbar + mobile Help section) to `openTutorial()`. Users can therefore choose to run it before joining; if opened over an auto-joined room it is safe because the practice table is local and leaves the live connection untouched.

### `useHashRoute` — legal-page routing

Hash-based view switch for the legal pages — no router dependency ([ADR 0013](../adr/0013-hash-based-legal-pages.md)). The hook parses `window.location.hash` leniently (`#/imprint`, `#imprint`, trailing slashes all normalize; unknown hashes resolve to `null`, i.e. the normal app), listens to both `hashchange` (hash edits) and `popstate` (back/forward across `pushState` entries), and exposes `route`/`navigate`. `navigate(route)` assigns the hash (adding a history entry so browser Back returns to the app); `navigate(null)` rewrites the URL via `pushState(pathname + search)` so `?room=` survives while the fragment is dropped. Lazy state initialization means a direct load of `/#/imprint` renders the legal page on first paint; the fragment never reaches the server, so this works on the static nginx image with no SPA fallback.

## Components

| Component | Responsibility |
| :--- | :--- |
| `App.tsx` | Orchestration: joins state, role-change toasts ("You are now the Dealer/AFK/Player"), vote/reveal/reset handlers, legal-route switching, opt-in tutorial entry-point wiring, sonner `<Toaster>` (receives the theme so toasts follow light/dark). Each page shell pads the top/left/right/bottom safe-area insets (the viewport opts into `viewport-fit=cover` in `index.html`) so content clears the status bar/notch, rounded corners, and home indicator; the sticky `Header` offsets its sticky position by the top inset and the `Toaster` uses safe-area-aware offsets. |
| `JoinView` | Room + display name form; reads `?room=` from the URL so shared links prefill. Has a “New here? Take the tour” link that opens the tutorial without submitting the form. |
| `Header` | Semantic `<header>` containing the brand/room ID (truncated, `min-w-0`) and the desktop control toolbar; composes the shared controls and `MobileNav` below `sm`. Sticky at the top safe-area inset so it stays below the status bar/notch when scrolled. The brand row keeps a truncated room ID so long names cannot push the page horizontally. Its optional `tour` mode reuses the exact same header and mobile menu for the tutorial: desktop shows the real role toggles plus Skip tour, while below `sm` the role toggles and Skip tour live in the shared drawer and the live-room controls are hidden. |
| `HeaderControls` | Shared presentational controls used by both desktop toolbar and mobile drawer: `ConnectionStatus` (`role="status"`, status-tinted; shows `Live` only when `ready`, i.e. welcomed with its first snapshot), `AfkToggle`, `DealerToggle` (active/inactive styling, disabled while disconnected), `HelpButton` (opens the tutorial; icon-only on desktop, labelled in the drawer), `InviteButton` (icon-only on desktop, labelled in the drawer, `aria-label` included), and `SkipTourButton` (tutorial mode; same header-button styling as the role toggles). All share focus-visible outlines and disabled/active styling. |
| `MobileNav` | Radix Dialog drawer opening from the right below `sm` (portalled to `document.body`, mounted only while open). Provides focus trapping/restoration to the burger, Escape and overlay dismissal, background scroll locking, internal scrolling with safe-area insets on all edges, reduced-motion-aware entry animation, and closes on any action or when the viewport crosses to `sm` (focus moves to the first enabled desktop control rather than the hidden burger). Closes before running an action so a throwing handler cannot leave it open, and its trigger uses a state-neutral `Menu` label with `aria-expanded` from Radix. Groups Game, Status, Appearance, Room, and Help controls in labelled sections. See [ADR 0017](../adr/0017-radix-dialog-mobile-drawer.md). |
| `VotingPanel` | One panel shell for the three stacked views (card grid, vote summary, dealer notice; AFK is a separate swap). All layers share one CSS grid cell, so the panel height always equals the tallest view and reveal/reset never shift the layout. Visibility switches `opacity-100` ↔ `opacity-0 invisible pointer-events-none` with a 300 ms crossfade (opacity + visibility, so the outgoing view fades out rather than vanishing); hidden layers also get `inert` + `aria-hidden` so buttons stay unreachable. Summary/dealer layers are vertically centered in the shell without nested panel chrome of their own. When the visible view changes (reveal, next round, dealer takeover, AFK toggling), focus moves to the new view's heading; the mount-time render is skipped so initial page load never steals focus. |
| `PlayerList` | Full-width Reveal/Next-Round buttons in the top bar for those authorized, with voting progress in the Reveal label (`Reveal Results (N/M)`, players only); per-player rows. The list is a `section` labelled `Players` so it stays an accessible region without a visible heading. |
| `UserStatus` | Per-player status glyph: dealer hand, AFK coffee, revealed vote card (`CardFront` with `size="mini"`), crown card back for a hidden vote, or an empty dashed slot; the dealer gets an overlay control to send a player AFK. The control appears on hover, on keyboard focus, and permanently on hover-less (touch) devices; the practice table can pin it visible via `showDealerAction`. Its accessible name is “Send <name> AFK”. Voted players bounce subtly before the reveal. |
| `TutorialDialog` | Full-screen Radix Dialog (`z-50`) opened from `App` while `tutorialOpen`; `Dialog.Title` stays as an sr-only “How to play” name. It reuses `Header` in tour mode rather than duplicating header markup: the brand, the **Backlog Royale** wordmark, the room indicator showing `practice`, the real `AfkToggle`/`DealerToggle` controls, Skip tour, and the shared `MobileNav` drawer all come from the same components as the game. On narrow screens the role toggles and Skip tour live inside that menu (the menu trigger also pulses when a lesson points at a role toggle), with no tutorial-only role panel or second header row. The guide is a prominent surface card with a large heading and `1rem` body copy on desktop; it stays pinned below the header at every width (keeping the layout's 24px gap), as a sticky side column from `sm` up inside the dialog body's single scroll area. Below `sm` the same guide element moves into the fixed bottom task/step-navigation panel (compact heading plus inline Reset, body copy, task strip, Back/step counter/Next in one surface panel) and the dialog body scrolls the practice table above it, so auto-scrolling a highlighted control into view cannot scroll the explanation away or underneath it. There is no extra nested scroll region around the practice table. Automatic scrolling respects `prefers-reduced-motion`. A persistent footer above the Back / step counter / Next (Finish) row holds the current task in an `aria-live="polite"` strip: **Your turn** with the prompt, switching to green **Task complete** with the feedback and a short pop animation when done, so the state stays visible even when the practice table is scrolled. The guide copy stays brief and action-led; consequences arrive after the attempt, and lessons with a surprising follow-up show it only in the completed state as a **Worth knowing** line with a lightbulb icon. Step changes reset the fixture and focus the guide heading; initial focus goes to the guide heading rather than the close button. If the highlighted practice control is below the fold on the new step (for example Reveal Results or the player-row coffee controls), the scroll area brings it into view so the pulsing cue is actually visible. |
| `TutorialPractice` | Composes the real `VotingPanel` and `PlayerList` against the local practice reducer (`tutorial/practiceRoom.ts`), keyed by step so local UI such as the card guide resets. It never imports the WebSocket hook or `sendAction`. The dealer’s per-row AFK controls are pinned visible only for the **Dealer and AFK** lesson while its task is active; every other dealer step matches the real game, where they appear on hover, keyboard focus, or hover-less devices. Voting and round controls remain the production components. Each step's `focus` target is passed down to the exact production element — each eligible `Card`, the Reveal Results button, the relevant `AfkToggle`/`DealerToggle`, each per-row dealer AFK button, or Return to Game — which gets the pulsing accent outline (`tutorial-attention`) until done. Controls that remain after completion turn green; the coffee controls stop pulsing once the task is complete. Reduced-motion preferences disable the pulse. |
| `tutorial/practiceRoom.ts` | Pure reducer and selectors for the practice table: vote validation/hiding, dealer takeover and demotion, dealer-free fallback, reveal waits for all players, reset clears votes and bumps the round, AFK vacates the dealer seat, only the AFK user can return, and a non-dealer targeting someone else falls back to toggling themselves. Fixed fixtures keep skipped actions from breaking later steps. |
| `Card` / `CardFront` / `CardFace` | Playing-card UI. `CardFront` renders the unified card face for `Card`, `VoteSummary`, and `UserStatus` mini revealed cards: one SVG holds the card chrome (theme fill/stroke + dot pattern) and both corner crowns, with an HTML center value overlay, so chrome, crowns, and the rotated bottom-right corner all scale/move together. `variant="neutral"` uses surface/line chrome, muted monochrome crowns, and the value's hover stroke for unselected voting cards while keeping the center value's band color; `size="mini"` shrinks the center face. `CardFace` renders the "A" abstain card as a Ban icon (`ABSTAIN_VALUE` sentinel centralized in `constants.ts`). |
| `CardGuide` | Inline `?` button beside the voting prompt. Its tooltip explains choosing an estimate by number, `?` for questions/explanations, `⊘` for abstaining, and changing votes until results are revealed; opens on hover, focus, or click/tap, click/tap pins it open and clicking/tapping again closes it, and it also closes on blur, Escape, or an outside press, and on pointer leave when it is neither pinned nor focused. It remounts closed whenever `VotingPanel` changes view or round key (reveal, next round, role change). The trigger uses `aria-describedby` only (tooltip semantics, not disclosure `aria-expanded`/`aria-controls`), and only while the tooltip is actually rendered. The tooltip renders through `TooltipLayer`, which positions it centered above the trigger, flips it below when there is not enough room above, clamps it horizontally to the viewport, tracks the trigger on scroll/resize and via a `ResizeObserver`, and dismisses itself when the trigger leaves the viewport. |
| `TooltipSurface` / `TooltipLayer` | Shared tooltip bubble chrome: `surface-3` background, `content` text, `line` border, and `shadow-xl` so it follows light/dark themes with high contrast. `TooltipLayer` portals the bubble to `document.body` with fixed positioning so it cannot be clipped by panel overflow, prefers centered placement above the anchor, flips below when needed, clamps to the viewport using the main content gutters (`px-4`/`sm:px-6`/`lg:px-8`) plus the safe-area insets, and tracks the anchor on scroll/resize and via a `ResizeObserver`. If neither side has room, it picks the roomier side, keeps the bubble clear of the anchor, and caps its height with internal scrolling instead of covering the trigger. It dismisses itself when the anchor scrolls completely out of view. Its `gap` padding forms a hover bridge; the layer stays anchored to the trigger's edge and absorbs any extra clearance needed for the top gutter into that padding so the bridge remains contiguous even when flipped below. Pointer enter/leave are forwarded to the caller so it can stay open while the pointer moves onto the tooltip (WCAG 1.4.13 hoverable). Used by `CardGuide`; the caller owns the trigger behavior (open/close, Escape, outside presses). |
| `VoteSummary` | Distribution as `count × card`, sorted by count with ties broken by `CARD_VALUES` order (matches the voting screen order). Accepts an optional `headingRef` so `VotingPanel` can move focus to its heading on reveal. |
| `ThemeToggle` | Shared segmented control used in both the header and the join screen (`role="group"` + `aria-pressed`, a plain-button pattern chosen over a `radiogroup` that lacked the arrow-key pattern). Chrome matches the app's outlined-surface button language: `rounded-xl` bordered surface with a `rounded-lg` highlighted active segment. |
| `Footer` | In-flow footer on all app views, pushed to the viewport bottom by the app's flex-column layout: version + Imprint/Privacy links. Not `position: fixed` — content must never scroll underneath it ([#126](https://github.com/j-stechmann/backlog-royale/issues/126)). Links are origin-absolute **without the query string** and open in a new tab — a bare relative hash would inherit `?room=` and the new tab would silently auto-join the room as a duplicate player. |
| `LegalPage` / `Imprint` / `PrivacyPolicy` | Legal views rendered by hash route: shared wrapper (heading, intro, back link, section layout) plus the imprint (§ 5 DDG) and privacy policy content. Replaces the app view tree entirely while active. |
| `Logo` | SVG card back with a second card tucked under it and only a gold crown emblem on the card; card chrome reads raw CSS variables (`var(--surface)`, `var(--accent-soft)`, `var(--accent)`) because Tailwind's `@theme inline` does not emit `--color-*` variables to `:root`. Crown and jewels are fixed brand colors; `CrownPaths` is shared with `CardBack`, which draws the hidden-vote mini card as one SVG so the crown stays locked to the card during the bounce animation, and the same artwork (muted) appears in card-front corners. |

<a id="derived-state-reset-heuristic"></a>

## Round identity

The server includes a `round` counter and an opaque room `instance` token in every `STATE`; an accepted `RESET` increments `round`, so a reset is observable even when it leaves users and `reveal` unchanged. A room recreated under the same ID (empty-room removal or server restart) gets a new `instance`, so it cannot be confused with an earlier room instance whose `round` happened to match. `useGameState` derives a round key from the room ID, instance, and round, and round-scoped client state is tied to that key rather than reset by a transition check:

- The selected vote is stored with the round key and server-assigned client ID under which it was chosen, and is exposed only while both still match. Changing rooms, room instances, or rounds clears it via the key; a reconnect also clears it because every connection receives a new server ID and loses the previous participant's vote.
- `VotingPanel` keys `CardGuide` on the view and round key, so a new round remounts the guide closed. Reveal and role changes still change the view and remount it as before.
- `handleReset` only sends `RESET`; it does not clear local state or bump a local counter. Local and remote resets follow the same server snapshot path.
- Voting cards and the other game-action controls (reveal/reset, header and player-list role/AFK toggles, AFK return-to-game) are disabled while disconnected and until the current connection has been welcomed (so the server-assigned ID is up to date) and that connection has delivered its first `STATE` (so the round key comes from a snapshot belonging to this connection, not a retained one from before a reconnect); the header's status pill likewise shows `Live` only once that same `ready` state is reached, so an open-but-not-yet-ready socket still reads `Reconnecting...`. `sendAction` also refuses to send until ready, and `handleVote` ignores input itself, so a pre-snapshot, pre-welcome, or offline click cannot send an action based on a retained snapshot or highlight a vote that the server did not record. `VOTE` includes the snapshot's `instance` and `round`; the server ignores a vote whose identity no longer matches, preventing a vote in flight across a reset from being applied to the new round without matching the UI.

This replaces the former voted-count/reveal heuristic ([ADR 0016](../adr/0016-explicit-round-in-state.md)). Role changes remain a separate reason to clear the selected vote.

## Interactive tutorial (practice table)

The opt-in tutorial is a client-side practice table, not a live-room overlay. It explains the round flow, the dealer and dealer-free modes, and the effects of becoming dealer or going AFK while reusing the real game components (`VotingPanel`, `PlayerList`, the cards, and the shared role controls). See [ADR 0018](../adr/0018-client-side-practice-table-tutorial.md).

- **No server interaction.** `TutorialPractice` wires the production components to `tutorial/practiceRoom.ts`, a small pure reducer over fictional participants. It never calls `sendAction` and does not open a WebSocket. The live server remains the authority for real rooms; the reducer only models the rule subset the lessons need.
- **Steps and fixtures.** `tutorial/steps.tsx` defines nine steps in contiguous role blocks: **Player** (welcome, cast your vote, reveal and reset), **Dealer** (become the dealer, run a round as dealer, dealer and AFK), **AFK** (go AFK, return to the game), and **Recap**. The Player block has no dealer fixtures and never mentions dealers; the concept is introduced at the start of the Dealer block. Taking the dealer seat is taught before any dealer-run round, and going AFK before returning. Each step starts from a fixed fixture, so skipping an interaction cannot leave a later lesson in a broken state. The copy follows a try-first pattern: short setup, a “Your turn” prompt, then feedback that names the result and an optional “Worth knowing” insight for unintuitive consequences (shown only after completion). Tasks detect their action in the local state, latch once completed, and keep Back/Next available without gating. A reset control restores the current step's fixture.
- **Presentation.** `TutorialDialog` reuses Radix Dialog as a full-screen modal above the page (overlay `z-40`, content `z-50`, safe-area padding on the content and footer). The header is the shared `Header` component in tour mode, so branding, room ID, role toggles, and the mobile drawer stay in sync with the real app (the drawer layers above the tutorial at `z-[60]`/`z-[70]`); on narrow screens the role toggles and Skip tour are in the menu. From `sm` up, the sticky guide card sits beside the practice table (matching the app's desktop breakpoint) and holds its distance below the header inside the dialog body's single scroll area; below `sm`, the guide is integrated into the fixed bottom panel with the task strip and Back / step counter / Next controls, leaving the dialog body to scroll the practice table above it. A persistent task strip above the footer's Back / step counter / Next always shows **Your turn** or **Task complete**, while only the exact control(s) the task asks for pulse with an accent outline; controls that remain after completion turn green, and off-screen targets scroll into view when a step opens. Step navigation focuses the guide heading; Skip tour and Finish close through the dialog.
- **Entry (strictly opt-in).** The tutorial never opens automatically and has no storage flag. Users start it from **New here? Take the tour** on the join screen (so they can run it before joining) or from the header/mobile **Help → How to play** control. Because the practice table is fully local, opening it over an auto-joined room is safe and leaves the live connection untouched. Closing, skipping, or finishing simply closes the dialog.
- **Reachability of the dealer AFK lesson.** In the real player list the dealer's AFK overlay is now visible on hover, on keyboard focus, and permanently on touch (`@media (hover: none)`); the tutorial pins it visible via `PlayerList.revealDealerActions` → `UserStatus.showDealerAction` only for the **Dealer and AFK** step while its task is active, so that step is usable without hover while other dealer steps keep the real game's hover/focus/touch behaviour. The action has an accessible name (`Send <name> AFK`).

## Legal pages (hash routing)

Imprint and Privacy Policy are reachable at `/#/imprint` and `/#/privacy`, with links in the bottom-right footer next to the version label. This is hash-based "routing" without a router dependency — consistent with the project's no-router stance (see the hooks above and [ADR 0013](../adr/0013-hash-based-legal-pages.md)):

- **Why a hash:** the frontend image serves static files with no SPA fallback, so path routes would 404 in production while working in the dev server. A hash fragment never reaches the server, so `/#/imprint` works everywhere with zero server configuration.
- **Why the links open in a new tab:** a live game must never be navigated away. The links are also origin-absolute and query-free so the new tab cannot inherit `?room=` and auto-join as a duplicate player.
- **Hash/query interplay:** `?room=` (query, read by `useGameState`) and the route fragment (hash, read by `useHashRoute`) are orthogonal. `joinRoom` strips the fragment when rewriting the URL so a leftover hash cannot re-cover the game after joining; on a legal page the "Back" link drops the hash while preserving `?room=`.

The legal content itself (imprint, privacy policy) is deployment-specific: self-hosters must supply their own ([Self-hosting](../guides/self-hosting.md#legal-compliance)).

## Theming and semantic tokens

- 24 semantic CSS color tokens (`base`, `surface`, `surface-2/3`, `surface-inverse`, `surface-highlight`, `line`, `glass`, `content`, `content-soft`, `mid-text`, `muted`, `content-inverse`, `accent`, `accent-text`, `accent-strong`, `accent-soft`, `warn`, `warn-strong`, `warn-soft`, `ok`, `danger`, `danger-strong`, `danger-soft`) are defined as raw `:root` variables with a single `.dark` override block, exposed to Tailwind v4 via `@theme inline` (so `bg-surface`, `text-content`, `border-line`, … work everywhere). Full rationale in [ADR 0009](../adr/0009-semantic-tokens-and-dark-theme.md).
- Components consume semantic utilities only; dark mode is a variable swap, not scattered `dark:` classes (the vote-band utility strings in `src/utils/theme.ts` are the deliberate exception, since they encode per-card hue rather than surface semantics).
- **Vote-band colors** (`getTheme`): ≤3 points → emerald, ≤8 → blue, ≤21 → rose, `?`/`A`/unknown → gray; each band carries text/bg/border/ring/shadow/hoverBorder with `dark:` variants (the point bands use `-900` backgrounds in dark mode so hue stays visible on the dark surface; the gray band uses `-800`).
- Accessibility decisions: `accent` (surfaces, blue-600 both modes) is split from `accent-text` (on-surface text/icons and focus rings, blue-600/blue-400) to keep WCAG AA contrast; `accent-strong`/`warn-strong` provide hover and active states; the hidden-vote card back exposes an accessible "Voted" label.

## Connection lifecycle

```text
join ──► connect ──► WELCOME (store ID) ──► STATE loop ──► (close?)
                ▲                                        │
                └──────── 3 s reconnect ◄────────────────┘
```

- **On close:** if the socket's generation is still current, mark disconnected and schedule a reconnect in 3 s. Stale sockets (generation mismatch) do nothing.
- **Failed handshakes:** a close *without* a prior `WELCOME` counts as a failed handshake (e.g. the server rejected the upgrade with HTTP 400 — the browser only surfaces a generic close, so a bad room link is indistinguishable from a transient outage). Three consecutive failed handshakes switch the header pill to an error message, but the retry loop keeps running so a server that comes back is still reachable; `WELCOME` clears the error and resets the counter. The counter also resets on every room/name change, so ordinary network blips never surface the error.
- **On room switch:** cleanup closes the socket and bumps the generation; the new connection carries `prevId` so the server evicts the ghost from the old room.
- **Multi-tab:** additional tabs of the same room never send `prevId`, so they do not evict each other. Sharp edge: `joinRoom` sets `prevIdToEvict` unconditionally, so a second tab that *submits the join form* (open URL without `?room=`, type a name, join) sends the shared localStorage ID and evicts the first tab's live connection — it reconnects fresh a moment later. Only the URL/auto-join and reconnect paths are guaranteed coexistence.

The server-side half of this lifecycle is in [Backend architecture](backend.md#identity-and-deduplication); the wire format is in the [protocol reference](../reference/protocol.md).

## Build-time version injection

`vite.config.ts` injects `__APP_VERSION__` from `frontend/package.json` via `define`; the `Footer` component renders it as a small in-flow label on every view ([Features](../product/features.md#version-indicator)). The same define is configured in `vitest.config.ts` so component tests can render the footer.