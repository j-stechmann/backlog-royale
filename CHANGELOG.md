# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added
- Optional interactive tutorial: a full-screen, ten-step “How to play” tour with its own **practice table** built from the real `VotingPanel`, `PlayerList`, cards, and `AfkToggle`/`DealerToggle` controls, wired to a local reducer over fictional players. Lessons are grouped into contiguous role blocks — Player (welcome, voting, reveal results, start the next round), Dealer (take the seat, run a round, dealer and AFK), AFK (go AFK, return to the game) — plus a recap. The Player block has no dealer fixtures or dealer lesson copy; the real header's Dealer toggle remains visible but disabled until the Dealer block, where taking the seat is taught before any dealer-run round. The tutorial reuses the real header and mobile menu, so the AFK/Dealer toggles stay in the header on desktop and in the menu on narrow screens instead of a tutorial-only role panel; the header keeps the Backlog Royale branding and reuses the room-indicator slot (showing `practice`) rather than adding a separate practice-table badge, and Skip tour matches the header-button styling. The guide is a prominent surface card with larger, full-contrast copy; lesson copy is try-first — a short setup asks the player to act, the completed state reports the result, and unintuitive consequences appear only afterward as a **Worth knowing** note. Each task lives in a persistent footer strip that reads “Your turn” and switches to a green “Task complete” state with live feedback, while only the exact target control(s) pulse with an accent outline until done — Next on the welcome step, each eligible card, the Reveal Results and Next Round buttons, the relevant role toggle, the per-row coffee controls, or Return to Game — and targets below the fold are scrolled into view when their step opens. It teaches voting and secret ballots, revealing and starting the next round, the dealer-free fallback, taking over the dealer seat (vote cleared, old dealer demoted, one dealer, stepping down), going AFK (vote cleared, excluded from progress and round controls, self-only return, dealer seat vacated), and a dealer sending players AFK (only they can return). Each lesson has a known fixture, a “Your turn” task with live feedback, and a reset control; the practice table itself never touches the WebSocket or live room state. The tour is strictly opt-in and has no first-run flag: it never opens automatically, so the join screen introduces the project first, and users start it from “New here? Take the tour” on the join screen or **How to play** in the desktop header and mobile Help section. See [ADR 0018](docs/adr/0018-client-side-practice-table-tutorial.md).
- Mobile controls now open in a proper right-side drawer instead of the cramped dropdown menu. Built on `@radix-ui/react-dialog`, the drawer traps focus, restores it to the burger on close, locks background scrolling, dismisses on Escape or an outside press, closes after any action, and closes automatically if the viewport widens to the desktop breakpoint (moving focus to the first enabled desktop control instead of the hidden burger). It groups the AFK/Dealer toggles, connection status, theme switch, and copy-invite action into labelled sections with full-width touch targets, internal scrolling, safe-area insets on all edges (the viewport now opts into `viewport-fit=cover`, the app shell pads away from the status bar/notch, rounded corners, and home indicator, and the sticky header, toasts, and tooltips also respect the insets), and a reduced-motion-aware slide-in animation.

### Changed
- Added a dedicated **Start the next round** step to the tutorial’s Player block: after revealing results, it prompts the learner to click **Next Round**, clears all practice votes (instead of re-seeding them for that lesson), and turns the Next Round control green on completion. The previous reveal step was renamed **Reveal results**.
- The tutorial’s task completion now tracks the live practice state instead of latching, so undoing the lesson action (stepping down as dealer, returning from AFK, or starting the next round) returns the task strip to “Your turn” and re-arms its target cue.
- Made the tutorial’s pulsing target cue more obvious: the accent outline now starts tight around the target and expands outward while fading, instead of pulsing its color in place.
- Added a task to the tutorial’s welcome step: it now prompts the learner to click **Next** to continue, and the Next button pulses until they move on to the next lesson.
- Opening the tutorial from a live room now leaves that room automatically: the client sends an explicit `LEAVE` action so the server removes the participant (clearing their vote and vacating the dealer seat if they held it), broadcasts the updated state to everyone else, sends a `LEFT` acknowledgement, and closes that socket; closing the tutorial waits for that `LEFT` acknowledgement before rejoining the room. If the `LEAVE` could not be acknowledged (for example the socket was already down, or closed without `LEFT`), reconnecting falls back to evicting the last server-assigned ID as `prevId` rather than the shared localStorage ID. When the tutorial was opened from a room, the skip and finish controls read **Skip and return to room** and **Finish and return to room**; when opened from the join screen they remain **Skip tour** and **Finish**.
- Removed location wording from the tutorial’s “Become the dealer” and “Go AFK” instructions so they work on desktop (header controls) and narrow screens (mobile menu) alike.
- Updated the tutorial’s recap step: the explanation now reads “That's the loop: vote, reveal, next round.” and “You may replay this tutorial by clicking "How to play" in a room or "New here? Take the tour" on the join screen.”, and the Player/Dealer/AFK role recap panels below it were removed.
- Updated the tutorial’s “Return to the game” step: the explanation now reads “You may return to the game at any point.”, the task-complete message reads “You've returned to the game.”, and the **Worth knowing** note reads “If you were a dealer before you went AFK, you're not automatically returned to that role.”
- Updated the tutorial’s “Go AFK” step: the explanation now reads “You may go AFK at any point.”, the task-complete message reads “You're now AFK.”, and the **Worth knowing** note reads “If you've voted in this round, that vote has now been removed. You are also no longer required to vote before the votes can be revealed.”
- Reworded the tutorial’s “Dealer and AFK” step: the explanation now reads “The dealer may send players AFK by clicking the coffee mug symbol on their card slot.”, the “Your turn” prompt reads “Send a player AFK by clicking the coffee mug symbol on their card slot.”, and the **Worth knowing** note reads “A dealer cannot return a player to the game, only the players themselves can.”
- Updated the tutorial’s “Run a round as dealer” completion copy: the task-complete message is now “You revealed the results, as before. Keep in mind: When a dealer is present in a room, only they can reveal the results.” and the **Worth knowing** note was removed.
- Reworded the tutorial’s “Run a round as dealer” explanation: it now reads “The dealer does not partake in voting. In this case, all players have already voted; you may now reveal the results.”
- Updated the tutorial’s “Become the dealer” copy to be independent of who currently holds the seat: the explanation describes the dealer as an optional player who can run the round for other players and tells the user to click the “Become Dealer” button to take the seat, the task-complete message is “You’re now the dealer.”, and the **Worth knowing** note is “If you’ve already voted in this round, your vote has now been discarded.” This stays accurate after stepping down and re-arming the task.
- Updated the tutorial’s “Reveal results” completion copy: the task-complete message is now “The results were revealed. You now see a summary of the votes, and what each player individually voted.” and the **Worth knowing** note was removed.
- Simplified the tutorial’s “Cast your vote” completion copy: the task-complete message is now “Your vote was recorded.” and the **Worth knowing** note is “Others see that you voted, but not what you voted.”
- Removed the “Try anything — nothing here changes a real room.” line from the tutorial’s welcome step.
- Removed the “How to play · <chapter>” eyebrow line from the tutorial guide card so the step title is the card’s only heading.
- Renamed the tutorial’s **Reset practice table** button to **Reset**.
- The dealer’s per-player AFK control is now reachable without hover: it appears on keyboard focus and stays visible on hover-less (touch) devices, has an accessible name (“Send &lt;name&gt; AFK”), and can be pinned visible in the tutorial’s practice rows. Added the shared `HelpButton` to the desktop toolbar and a Help section to the mobile drawer.
- Refactored the header controls into shared `HeaderControls` (`ConnectionStatus`, `AfkToggle`, `DealerToggle`, `InviteButton`) used by both the desktop toolbar and the mobile drawer, removing duplicated control markup/classes. Desktop controls no longer call mobile menu close logic (which previously tried to focus a hidden burger button) and the drawer wraps handlers itself to close before running the action, so a throwing handler cannot leave it open. The burger trigger keeps a state-neutral `Menu` label (state is exposed via `aria-expanded`). The share button now has an accessible `aria-label`, the connection pill is announced via `role="status"`, and header/theme controls share explicit `focus-visible` outlines. The top bar now uses a semantic `<header>` landmark. See [ADR 0017](docs/adr/0017-radix-dialog-mobile-drawer.md).

### Fixed
- The tutorial's unacknowledged-leave fallback now records the participant ID assigned to a socket that was still mid-handshake when the tour opened, so resuming after a failed `LEAVE` evicts that ID instead of a stale one; a `LEAVE` whose send throws now also closes the leaving socket instead of leaving it unowned.
- Room registration and empty-room teardown are now serialized under the hub lock, so a client rejoining an empty room at the moment its last participant leaves (for example closing the tutorial in a solo room, which sends `LEAVE` and immediately reconnects) can no longer be handed a room whose event loop is about to exit and never receive `STATE`.
- The tutorial’s **Become the dealer** lesson no longer counts a phantom vote for the demoted fixture dealer after revealing results before taking the seat: demoting a dealer clears the latent fixture vote, so the voting summary cannot show a vote while that player’s row still reads as unvoted. The fixture vote is still re-seeded after **Next Round** so the lesson remains completable.
- Player rows now show their focus outline only for keyboard-visible focus (`focus-visible`), so clicking a row in a live room does not display the outline reserved for keyboard focus after the dealer sends a player AFK. The tutorial's mobile menu description is now tour-specific instead of announcing room controls and settings that are not present in tour mode.
- Activating the dealer's per-player AFK control from the keyboard now moves focus to that player's row before the action runs, so focus stays on the updated row (instead of falling to the dialog container or page body) when the coffee button unmounts as the player becomes AFK. Pointer clicks are unchanged; rows are programmatically focusable with a visible focus outline. This also covers the tutorial's **Dealer and AFK** lesson.
- The tutorial's **Reset** now keeps focus on the guide heading even when restoring the step fixture changes the practice view (for example after revealing results), instead of letting the practice table's view-change focus effect move focus away.
- The dealer's per-player AFK control now uses the same “Send &lt;name&gt; AFK” text for its hover title as its accessible name, instead of the misleading “Toggle AFK”.
- The practice table's **Next Round** now returns fictional players sent AFK to the game (unless they are AFK in the step fixture) before re-seeding votes, so sending every practice player AFK during a dealer lesson can no longer leave **Reveal Results** disabled at `0/0` and the task impossible to complete; deliberate dealer/player role changes are still kept, and the guide's **Reset** restores the full fixture.
- Tutorial focus restoration after a desktop/mobile breakpoint change or dismissing the **View too small** warning now also recovers when Radix FocusScope moves focus to the dialog container during the layout swap, returning focus to the new guide heading instead of leaving it on the dialog.
- The tutorial **Reset** button now re-scrolls the re-armed pulsing target into view (and returns the mobile footer to the guide top), so resetting after scrolling away no longer leaves the lesson’s cue off-screen.
- The dealer’s per-player AFK control now also shows beside the status slot on hybrid touch-capable devices (`@media (any-pointer: coarse)`), instead of remaining an invisible, tappable overlay over the status glyph when the primary pointer supports hover.
- Moved the header toolbar/mobile drawer and tutorial desktop breakpoint from `sm` (40rem) to `lg` (64rem), so the added Help button and the tutorial's longer return label no longer overflow the header or overlap the brand around 640–850px viewports.
- Capped the tutorial's bottom guide/task panel height and moved Back / step counter / Next into a pinned footer row, so long completion feedback cannot push step navigation below the viewport on short supported screens (for example 320×440).
- Crossing the desktop/mobile breakpoint while the tutorial is open no longer drops focus to the document body when the focused guide heading or Reset button is remounted; focus returns to the new guide heading, while controls that survive the layout swap keep their focus.
- Scoped the tutorial’s Escape and outside-press tooltip guard to the practice table’s own card-guide tooltip layer, so a pinned tooltip left open in a live room behind the tour no longer swallows the first Escape press.
- Made the tutorial’s **Dealer and AFK** task ignore participants who are already AFK in its fixture by deriving that set from the fixture instead of hard-coding the fixture player’s id.
- Added an explicit `LEAVE` client action that removes the calling participant from the room immediately (clearing their vote and dealer seat, broadcasting the updated state to the remaining participants, sending a `LEFT` acknowledgement, and closing their socket). Tutorial pause now uses `LEAVE` and waits for `LEFT` before resuming, so the returning participant joins fresh without relying on `prevId`; if the socket is open but still mid-handshake, the client waits for `WELCOME` and its first `STATE` snapshot before sending `LEAVE` so the action cannot race room registration and be dropped. If no open socket exists, the socket closes without `LEFT`, or the acknowledgement times out, resume still falls back to evicting the last server-assigned ID so a stale participant from a network interruption cannot linger as a duplicate row or hold the dealer seat. The initial localStorage ID is never used for this, preserving multi-tab coexistence. See [ADR 0020](docs/adr/0020-explicit-leave-action.md).
- The tutorial now shows a **View too small** warning (with a close/skip control) instead of rendering a clipped layout when the viewport is below 320×440 CSS pixels — for example on a rotated phone — and restores the tour when the viewport becomes large enough again. The warning suggests rotating to portrait, enlarging the window, or adjusting the zoom level.
- The tutorial now re-checks its highlighted target on viewport resize/orientation changes as well as step changes, so a rotated device or a breakpoint layout switch scrolls the pulsing cue back into view if it moved below the fold.
- The tutorial’s card-guide tooltip portal now opts back into pointer events, so it can be hovered and clicked inside the modal dialog instead of letting pointer events fall through to the tutorial controls underneath.
- Closing the tutorial now restores focus to the clicked opener even in browsers that do not move focus to buttons on pointer click, instead of returning to whatever control happened to be focused before. If the opener is unavailable or disabled on close, focus falls back to the visible tour entry control.
- The tutorial practice table re-seeds player votes from the step fixture after **Next Round** (keeping any role changes), so clicking reset before revealing cannot leave a Reveal task waiting on fictional players who can never vote again or a disabled pulsing Reveal control.
- The tutorial's last-step footer and **View too small** warning no longer clip their long **Finish and return to room** / **Skip and return to room** labels on narrow screens: the footer navigation row wraps with the return-to-room finish button on its own full-width row below `sm`, and the warning skip control grows vertically with wrapped text.
- The practice table's **Become the dealer** lesson no longer dead-ends after **Next Round**: the fixture dealer carries a fallback vote that `reseedFixtureVotes` uses once that fictional participant has been demoted to a player, so the round can still be revealed instead of staying disabled waiting for a vote no fictional player can cast.
- The tutorial dialog body now returns to the top when a step’s target is outside the scroll area (header toggles, the welcome **Next** button, or the recap), so stepping from the scrolled **Dealer and AFK** player rows to **Go AFK** no longer leaves the new AFK panel above the viewport; the sr-only dialog description was also made generic so screen readers do not hear dealer/AFK concepts during the Player block.
- The tutorial now disables header AFK/Dealer toggles that are not part of the current lesson, in both the desktop toolbar and the mobile drawer. Only the relevant toggle stays interactive for **Become the dealer** (dealer), **Go AFK** (AFK), and **Return to the game** (AFK), and the recap leaves both open; off-script role changes can no longer hide or disable a lesson’s pulsing target (for example stepping down as dealer during **Run a round as dealer** or **Dealer and AFK**, or going AFK during **Cast your vote**).
- Documented the tutorial-driven desktop header breakpoint (`sm` → `lg`) in ADR 0019, superseding only the breakpoint clause of ADR 0017 via a backlink note rather than rewriting the merged ADR's decision. ADR 0017 carries a `Superseded by` link to ADR 0019, and the ADR process now states that accepted ADRs are immutable apart from a short supersession note/link.
- Closing the tutorial after a legal-page hash-route change now restores focus to the legal page’s **Back** control instead of leaving it on the document body.
- On hover-less (touch) devices, the dealer’s per-player AFK control now sits beside the player’s status glyph instead of permanently covering the voted/unvoted card.
- Pressing Escape or interacting with the tutorial’s card-guide tooltip no longer closes the whole tutorial; the dialog ignores Escape and outside interactions that originate inside the tooltip portal, and a pointer press inside the tooltip keeps both the tooltip and the tour open.
- The tutorial’s focus restoration now falls back when no element had focus when the tour opened (for example after a touch tap that did not focus the opener): it returns to the join-screen tour button, the desktop **How to play** control, or the mobile menu trigger for the current view.
- The tutorial’s focus restoration after closing now targets the visible desktop or mobile control when the viewport switched between breakpoints while the tour was open, instead of trying to focus the hidden mobile menu trigger.
- The tutorial now stays mounted across a legal-page hash-route change instead of being unmounted without its close path, so it keeps its state until the user closes it, then resumes any paused room connection and does not reopen when returning to the app route.
- The tutorial no longer pins the dealer’s coffee-mug AFK controls visible across every dealer step. They are pinned only for the **Dealer and AFK** lesson while its task is active; the other dealer lessons now match the real game, where the controls appear on hover, keyboard focus, or hover-less (touch) devices.
- The tutorial guide panel now stays pinned below the header at every screen size, keeping the same 24px gap as the rest of the tutorial content, while only the practice table scrolls above it. On narrow screens below `lg` the guide is integrated into the same bottom panel as the task strip and Back / step counter / Next controls (compact title with inline Reset) so the explanation stays fully visible without taking a separate card's vertical space; desktop keeps the side guide card. The bottom panel scrolls its guide/task content internally when needed and brings the task strip into view on completion so long feedback and **Worth knowing** notes remain visible, while step changes return to the top of the new guide. Previously it was only sticky at `lg` and touched the header while stuck, so on mobile and tablet views it could scroll out of view — especially when a step auto-scrolled a highlighted control into view. The dialog body is the single scroll area (the practice table is no longer a separate nested scroll region), and step auto-scrolling respects `prefers-reduced-motion`.
- The tutorial header now reuses the real `Header` and `MobileNav` components instead of duplicating header markup and inline role controls. On narrow screens the AFK/Dealer toggles and Skip tour live in the shared menu drawer (matching the game header), with the menu trigger pulsing when a lesson points at a role toggle; desktop keeps the same toolbar with Skip tour styled via the shared header control component.
- Round boundaries are now explicit: `STATE` carries a server-owned `round` that increases on every accepted `RESET`, even when the resulting room is already empty and unrevealed, plus a per-room-instance `instance` token so a recreated room (including a single-client reconnect after the empty room closed) cannot be confused with an earlier room at the same round. The frontend scopes the selected card and round-local UI such as the card guide to room + instance + round instead of inferring resets from vote-count or reveal transitions, and a local reset no longer advances its own counter. Remote empty resets now close the guide and clear the selection, while unrelated transitions no longer do, and voting cards plus the other game-action controls (reveal/reset, role/AFK toggles, AFK return-to-game) stay disabled, the header status pill stays "Reconnecting..." until that same ready state, and `sendAction` refuses to send while disconnected and until the current connection has been welcomed and delivered its first `STATE` snapshot (a retained snapshot from a previous connection does not count), with stale socket events from a superseded connection ignored by the generation guard. `VOTE` now carries the snapshot's `instance` and `round`; the server rejects votes for a previous room instance or round (including votes from pre-upgrade frontend tabs that omit those fields, which must be reloaded to resume voting), and the selected vote is also cleared when a reconnect assigns a fresh client ID (which drops the old participant's vote). The protocol fields are documented in the [protocol reference](docs/reference/protocol.md).

## [1.11.0] - 2026-12-27

### Added
- Inline card guide on the voting screen: a small `?` button at the end of the prompt explains choosing an estimate by number, `?` for questions or missing information, `⊘` for abstaining, and that votes can change until results are revealed. It opens on hover, keyboard focus, or click/tap; clicking or tapping pins it open, and clicking/tapping again closes it. It also closes on blur, Escape, or an outside press, and on pointer leave when it is neither pinned nor focused. The guide resets on reveal, a new round, or a role change. It uses a theme-matched `TooltipSurface` style (`surface-3` background / `content` text), and the `?` button keeps the browser's default focus outline like the other focusable controls. The `?` trigger icon matches the prompt text size, and the tooltip body uses the same `text-sm` size as the prompt. The tooltip renders in a fixed `TooltipLayer` portal, centered above its trigger without an arrow; the layer flips below when there isn't room above, stays anchored to the trigger and absorbs top-gutter clearance into its bridge padding so the hover bridge remains contiguous, clamps horizontally to the viewport using the same responsive gutters as the page content, caps its height (scrolling internally) instead of covering the trigger when neither side fits and constrains the tooltip width to the scroll container so classic scrollbars cannot cause horizontal overflow, remains open while the pointer moves onto the tooltip (WCAG 1.4.13 hoverable), tracks the trigger on scroll/resize and via a `ResizeObserver`, and closes when the trigger scrolls out of view. The `?` trigger exposes only tooltip description semantics (`aria-describedby`, present only while the tooltip is open) rather than disclosure attributes (`aria-expanded`/`aria-controls`).

### Changed
- Redesigned the logo and favicon from scratch as a card back with a second card tucked under it and only a gold crown emblem on the card (finials, jeweled band, red center jewel, blue side jewels). The crown uses an amber-900 outline for definition against the gold fill; its bright gold fill keeps the emblem legible in dark mode, though the dark outline itself remains low-contrast against the dark card surface (replacing the v1.9.0 amber-700 stroke note). The inline `Logo` component follows the theme via `--surface`, `--accent-soft`, and `--accent`; the crown is shared with the player-list card back.
- Replaced the green voted checkmark in the player list with a single crown card back (the card-back part of the logo, not the full stacked logo) when a player has voted but results are not revealed. It follows the theme via the `--surface`/`--accent` tokens, keeps the subtle bounce, and exposes an accessible "Voted" label.
- Replaced the small duplicated corner values on card fronts (voting cards, vote summary cards, and revealed mini cards) with the crown mark in the same corners; the center value/icon remains unchanged.
- Unified card fronts into one `CardFront` component used by voting cards, vote-summary cards, and revealed player-list mini cards: one SVG draws the card chrome, dot pattern, and both corner crowns, with the center value overlaid. Added `svgBg`/`svgBorder`/`svgHoverBorder` theme classes for SVG card fills, strokes, and unselected hover borders, standardized mini cards on the same 2:3 aspect ratio as large cards and matched `CardBack` to it, kept the 300 ms fill/stroke transition on the card chrome, and removed the now-unused `CardSurface` and `card-corner-rotated` utility. Unselected voting cards use the neutral variant's surface/line chrome, neutral dot pattern, and muted monochrome crowns while keeping the value-band color on the center number, and corner crown inset was restored to match the previous placement.
- Moved the voting progress count out of the player-list header badge into the "Reveal Results" button label, which now reads "Reveal Results (N/M)" (players only, dealer and AFK excluded). Removed the "Players" heading and icon, and the two round-control buttons now fill the player-list header (stacking on narrow screens); the header is omitted when the viewer cannot manage the round. The player list remains exposed as a labelled "Players" region for assistive technology.
- Reworded the voting screen card-guide tooltip to explain choosing story points, `?`, `⊘` for abstaining, and that votes can change until results are revealed.
- Switched focus indicators in `CardGuide`, `JoinView`, `Footer`, `LegalPage`, `Imprint`, and `PrivacyPolicy` from `accent` to the theme-aware `accent-text` token so they stay legible in both light and dark modes. This was picked up while reviewing and fixing the card-guide work.

### Removed
- The unreachable "Voting is locked" hover tooltip on voting cards (cards are only disabled while the voting layer is hidden).

### Fixed
- Kept the crown attached to the hidden-vote card during its subtle bounce by drawing the mini card back and crown in a single SVG (`CardBack`), instead of layering a separate crown SVG inside an HTML card.
- Kept the hover lift on voting and result cards while fixing the bottom-right corner marker drifting relative to the card. Tailwind v4's `rotate-180` utility emits the individual CSS `rotate` property, which can render out of sync with the card while its ancestor translates on hover; the unified `CardFront` SVG now draws chrome, pattern, and both corner crowns together with the rotated corner as an SVG transform, so it stays locked to the card.
- Fully qualified all Dockerfile base images with `docker.io/...` (`library/node`, `nginx/nginx-unprivileged`, `library/golang`, `library/alpine`). `nginx/nginx-unprivileged` is not in Podman's short-name alias list, so on hosts without an `unqualified-search-registries` entry in `registries.conf` the frontend build failed with "short-name ... did not resolve to an alias and no containers-registries.conf(5) was found"; Docker and Podman now resolve the same images without host-side configuration. This was picked up while reviewing and fixing the card-guide work.

## [1.10.21] - 2026-12-17

### Security
- Patched the open Dependabot alert for `semver` ([GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6), [CVE-2026-137201](https://nvd.nist.gov/vuln/detail/CVE-2026-137201), moderate, CVSS 6.2: ReDoS in range parsing): bumped 6.3.1 → 6.3.2. Parsing a range with a long run of `v` or `=` characters scales quadratically, so a crafted ~64 KB range blocks the event loop for seconds; the fix swaps the regex-based comparator whitespace normalization for a scanner. This repo never parses untrusted ranges — the 6.x copy is dev-only, reached through `@babel/core` (`eslint-plugin-react-hooks`) and only sees version strings from the dependency tree at lint time, so no path was reachable. The fix landed inside the declared range (`^6.3.1`), so no `overrides` entry was needed: the lockfile absorbed it and `package.json` is unchanged. The other `semver` copy (`typescript-eslint`, 7.8.6) was already patched.
- `npm audit` in `frontend/` now reports 0 vulnerabilities (was 1 moderate).

### Technical
- Updated frontend dependency: lucide-react (1.88.0 → 1.91.0).
- Updated frontend dev dependencies: @types/node (26.6.11 → 26.6.12), @types/react (19.3.3 → 19.3.4), eslint (10.16.0 → 10.17.0), jsdom (31.0.1 → 31.3.0), postcss (8.5.34 → 8.5.35), typescript-eslint (8.74.0 → 8.76.0), vite (8.4.1 → 8.4.3).
- Updated frontend base image: nginx/nginx-unprivileged (1.31.9-alpine3.24 → 1.31.11-alpine3.24).

## [1.10.20] - 2026-12-17

### Security
- Bumped the frontend Docker builder image: node (26.14.0-alpine3.23 → 26.15.1-alpine3.25), moving it onto the release that fixes [CVE-2026-143945](https://nvd.nist.gov/vuln/detail/CVE-2026-143945) (critical, CVSS 9.8, CWE-416: use-after-free in the V8 JSON parser bundled with Node.js 26). Malformed, deeply nested `JSON.parse()` input makes the iterative parser return early from syntax-error paths without unwinding its continuation stack, so per-level `HandleScope`s close out of order and a still-live handle block is freed and reused; the call throws `SyntaxError` as expected but the process keeps running with corrupted memory, which means `try`/`catch` and framework JSON body parsers offer no protection. A remote unauthenticated attacker gets a crash, and the project demonstrated RCE under narrow conditions (endpoint echoing parsed JSON back, exact binary, no reverse proxy). Affects Node.js 26.0.0–26.15.0 only — 22 and 24 ship older V8 builds without the affected code. No path was reachable here: the builder is the only Node.js surface in the repo (backend is Go, the nginx runtime stage serves static files, and CI's floating `node-version: 26` already resolves to ≥ 26.15.1), and nothing in the build parses attacker-controlled JSON — `npm ci`, `vite build`, `tsc`, `eslint` and `vitest` only see repository data. The bump also moves the builder base from Alpine 3.23 to 3.25, because the `node` image dropped its `-alpine3.23` variant on 26.15.x; the published `node:26.15.1-alpine3.25` config reports `NODE_VERSION=26.15.1`.

### Technical
- Corrected the stale Docker base-image pins in the toolchain table ([Development setup](docs/development/setup.md)) and the build-stage table ([Self-hosting](docs/guides/self-hosting.md)) to match the Dockerfiles: golang 1.27.4-alpine3.23, node 26.15.1-alpine3.25, alpine 3.25.0.

## [1.10.19] - 2026-12-08

### Documentation
- Added the [0rwx](https://0rwx.com) **AI:W WRITE** label to the README footer, using the CC0 light/dark SVGs vendored in `assets/0rwx/` ([#192](https://github.com/j-stechmann/backlog-royale/issues/192)). The light/dark variants are selected with GitHub's `#gh-light-mode-only` / `#gh-dark-mode-only` URL fragments so the label follows the reader's GitHub theme setting, not the OS color scheme.

### Technical
- Updated frontend dependency: lucide-react (1.83.0 → 1.88.0).
- Updated frontend dev dependencies: @vitejs/plugin-react (6.3.0 → 6.3.1), globals (17.14.0 → 17.15.0), minimatch (11.0.4 → 11.0.10), vite (8.4.0 → 8.4.1).
- Updated frontend build image: node (26.13.1-alpine3.23 → 26.14.0-alpine3.23).
- Updated backend runtime image: alpine (3.24.4 → 3.25.0).
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.19.

## [1.10.18] - 2026-12-01

### Security
- Patched the open Dependabot alert for `cross-spawn` ([alert #26](https://github.com/j-stechmann/backlog-royale/security/dependabot/26), [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [CVE-2026-137199](https://nvd.nist.gov/vuln/detail/CVE-2026-137199), critical: command injection on Windows when spawning batch files): bumped 7.0.6 → 7.1.2. The escape hatch for batch-file arguments only covered npm cmd-shims in `node_modules/.bin`, so a batch file that forwards arguments with `%*` (e.g. `npm.cmd`, globally installed shims, user `.bat` files) let a crafted argument break out of its quotes and run arbitrary commands; 7.1.2 escapes the arguments the way Rust does after BatBadBut and rejects line breaks. The package is dev-only here — pulled in transitively by `eslint@10.16.0` (`^7.0.6`), absent from the app bundle and both runtime images — and the vector is Windows-only while CI and Docker build on Linux, so no path was reachable. The fix landed inside `eslint`'s declared range, so unlike the `minimatch` case in 1.10.13 this needed no `overrides` entry: the lockfile absorbed it and `package.json` is unchanged. Done by hand rather than by Dependabot: the weekly dev group cannot produce one (it skips indirect updates that already satisfy their parent's range).
- `npm audit` in `frontend/` now reports 0 vulnerabilities (was 1 critical).

### Technical
- Updated frontend dependency: lucide-react (1.77.0 → 1.83.0).
- Updated frontend dev dependencies: @types/node (26.6.6 → 26.6.11), @types/react (19.3.0 → 19.3.3), autoprefixer (10.7.0 → 10.7.1), eslint (10.15.0 → 10.16.0), postcss (8.5.33 → 8.5.34), typescript-eslint (8.73.0 → 8.74.0), vite (8.3.8 → 8.4.0), vitest (5.1.1 → 5.1.2).
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.18.

## [1.10.17] - 2026-11-24

### Technical
- Updated frontend dependency: lucide-react (1.73.0 → 1.77.0).
- Updated frontend dev dependencies: @testing-library/jest-dom (7.0.1 → 8.0.0), autoprefixer (10.6.2 → 10.7.0), eslint-plugin-react-refresh (0.5.7 → 0.5.8), typescript-eslint (8.72.2 → 8.73.0), vitest (5.1.0 → 5.1.1). `@testing-library/jest-dom` 8 requires vitest ≥5; the frontend is on 5.1.1.
- Updated backend build image: golang (1.27.3-alpine3.23 → 1.27.4-alpine3.23).
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.17.

## [1.10.16] - 2026-11-19

### Security
- Updated the frontend runtime image to nginx 1.31.9 (`nginxinc/nginx-unprivileged:1.31.7-alpine3.24` → `nginx/nginx-unprivileged:1.31.9-alpine3.24`), which contains the fixes for [CVE-2026-123007](https://nvd.nist.gov/vuln/detail/CVE-2026-123007), [CVE-2026-125283](https://nvd.nist.gov/vuln/detail/CVE-2026-125283), and the rest of the `nginx2root` set ([xint.io](https://xint.io/blog/nginx2root-remote-code-execution)). With the current default config the frontend serves static files over HTTP/1.1 only, so no nginx2root path is reachable today, but the pin is bumped so the runtime no longer lags the fixed release. The image moved from the stale `nginxinc` Docker Hub namespace to the official `nginx` namespace; uid 101, port 8080, and default config are unchanged.

### Technical
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.16.

## [1.10.15] - 2026-11-17

### Technical
- Updated frontend dependencies: lucide-react (1.70.0 → 1.73.0).
- Updated frontend dev dependencies: @vitejs/plugin-react (6.2.1 → 6.3.0), eslint (10.14.0 → 10.15.0), jsdom (31.0.0 → 31.0.1), postcss (8.5.32 → 8.5.33), typescript-eslint (8.72.1 → 8.72.2), vite (8.3.6 → 8.3.8).
- Updated frontend build image: node (26.13.0-alpine3.23 → 26.13.1-alpine3.23).
- Updated backend runtime image: alpine (3.24.3 → 3.24.4).
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.15.

## [1.10.14] - 2026-11-10

### Technical
- Updated frontend dependencies: lucide-react (1.66.0 → 1.70.0).
- Updated frontend dev dependencies: @tailwindcss/postcss (4.3.3 → 4.3.5), @vitejs/plugin-react (6.1.2 → 6.2.1), globals (17.13.0 → 17.14.0), jsdom (30.1.3 → 31.0.0), vite (8.3.5 → 8.3.6), vitest (5.0.5 → 5.1.0).
- `npm audit` in `frontend/` reports 0 vulnerabilities.
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.14.

## [1.10.13] - 2026-11-03

### Security
- Patched the open Dependabot alert for `minimatch` ([alert #25](https://github.com/j-stechmann/backlog-royale/security/dependabot/25), [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), medium: globparts amplification allowing CPU denial of service): bumped 10.2.6 → 11.0.4. Dependabot had been failing to open a PR for weeks because no fixed 10.x release exists (the advisory covers `< 11.0.1`) and both consumers — `eslint` and `@typescript-eslint/typescript-estree` — still declare `^10`, so no in-range resolution could clear it. `frontend/package.json` now carries a scoped `overrides` entry pinning `minimatch` to `^11.0.4`; ESLint's glob/ignore resolution is unchanged in practice (verified: 37 files linted, no diagnostics) and the package is dev-only — it is not in the app bundle, so there is no runtime impact.
- Bumped the dev-only `zod` (via `eslint-plugin-react-hooks` → `zod-validation-error`) 4.4.3 → 4.6.7, clearing the high-severity [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) memory-exhaustion advisory. Within the upstream declared range, so the lockfile absorbed it with no `package.json` change.
- `npm audit` in `frontend/` now reports 0 vulnerabilities (was 13: 12 moderate, 1 high).

### Docs
- Corrected the stale Docker base-image pins in the toolchain table ([Development setup](docs/development/setup.md)) and the build-stage table ([Self-hosting](docs/guides/self-hosting.md)) to match the Dockerfiles after the 1.10.12 bumps: golang 1.27.3-alpine3.23, node 26.13.0-alpine3.23, alpine 3.24.3, nginxinc/nginx-unprivileged 1.31.7-alpine3.24.
- Documented the `overrides` escape hatch (and when not to reach for it) in [Dependency management](docs/development/dependencies.md).

### Technical
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.13.

## [1.10.12] - 2026-11-03

### Technical
- Updated frontend dependencies: lucide-react (1.61.0 → 1.66.0).
- Updated frontend dev dependencies: @types/node (26.6.5 → 26.6.6), autoprefixer (10.6.1 → 10.6.2), eslint (10.13.0 → 10.14.0), postcss (8.5.31 → 8.5.32), typescript-eslint (8.72.0 → 8.72.1).
- Updated frontend build image: node (26.12.1-alpine3.23 → 26.13.0-alpine3.23).
- Updated backend Docker builder image: golang (1.27.2-alpine3.23 → 1.27.3-alpine3.23).
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.12.

## [1.10.11] - 2026-10-27

### Technical
- Updated frontend dependencies: lucide-react (1.59.0 → 1.61.0).
- Updated frontend dev dependencies: postcss (8.5.30 → 8.5.31), typescript-eslint (8.71.2 → 8.72.0), vite (8.3.4 → 8.3.5).
- Updated frontend runtime image: nginxinc/nginx-unprivileged (1.31.6-alpine3.24 → 1.31.7-alpine3.24).
- Updated backend runtime image: alpine (3.24.2 → 3.24.3).
- Updated the CI GitHub Action: docker/login-action (v4.6.0 → v4.7.0).
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.11.

## [1.10.10] - 2026-10-23

### Security
- Bumped the frontend Docker builder image: node (26.12.0-alpine3.23 → 26.12.1-alpine3.23), pulling in the Node.js security release of 2026-10-21 that fixes [CVE-2026-111497](https://nvd.nist.gov/vuln/detail/CVE-2026-111497) (high: out-of-bounds write in the bundled Brotli decoder, potentially remotely exploitable via maliciously crafted Brotli-compressed input). The builder is the only Node.js surface in the repo (backend is Go; nginx runtime stage never decompresses Brotli; CI's floating `node-version: 26` already resolves to ≥ 26.12.1) and `npm ci`/`vite build` do not decode untrusted Brotli streams, so practical exposure was limited to the build stage — bumped anyway to keep the version pins off known-vulnerable releases ([Self-hosting](docs/guides/self-hosting.md)).

### Technical
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.10.

## [1.10.9] - 2026-10-20

### Technical
- Updated frontend dependencies: react and react-dom (19.3.0 → 19.3.1), lucide-react (1.55.0 → 1.59.0).
- Updated frontend dev dependencies: eslint (10.12.0 → 10.13.0), jsdom (30.1.2 → 30.1.3), postcss (8.5.29 → 8.5.30), typescript-eslint (8.71.1 → 8.71.2), vitest (5.0.3 → 5.0.5).
- Updated frontend build image: node (26.11.1-alpine3.23 → 26.12.0-alpine3.23), runtime image: nginxinc/nginx-unprivileged (1.31.5-alpine3.24 → 1.31.6-alpine3.24).
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.9.

## [1.10.8] - 2026-10-15

### Technical
- Updated frontend dependencies: lucide-react (1.51.0 → 1.55.0).
- Updated frontend dev dependencies: @types/node (26.6.4 → 26.6.5), @vitejs/plugin-react (6.1.1 → 6.1.2), jsdom (30.1.1 → 30.1.2), postcss (8.5.28 → 8.5.29), typescript-eslint (8.71.0 → 8.71.1), vite (8.3.2 → 8.3.4).
- Updated backend Docker builder image: golang (1.27.1-alpine3.23 → 1.27.2-alpine3.23).
- Updated frontend build image: node (26.10.0-alpine3.23 → 26.11.1-alpine3.23).
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.8.

## [1.10.7] - 2026-10-08

### Security
- Patched the open Dependabot alert for `brace-expansion` ([GHSA-q2hr-2g5m-vwhr](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr), medium: quadratic-time expansion of the `{a},b}` rewrite allowing CPU denial of service): the dev-only transitive dependency (via `minimatch` → eslint tooling) was bumped 5.0.9 → 5.0.12 in `frontend/package-lock.json` — lockfile-only, no package.json change, no runtime impact.

### Technical
- Updated frontend dependencies: lucide-react (1.48.0 → 1.51.0).
- Updated frontend dev dependencies: @types/node (26.6.3 → 26.6.4), eslint (10.11.0 → 10.12.0), globals (17.12.0 → 17.13.0), source-map-js (1.2.1 → 1.2.2), typescript-eslint (8.70.1 → 8.71.0), vite (8.3.1 → 8.3.2), vitest (5.0.2 → 5.0.3).
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.7.

## [1.10.6] - 2026-10-03

### Added
- A fourth CI gate, `lighthouse`: Lighthouse CI (the engine behind Google PageSpeed Insights) runs against the built frontend on every push and PR to `main`/`develop`, hard-gating all four categories (performance, accessibility, best-practices, SEO) at ≥ 0.9, asserted on the median of 3 runs to absorb shared-runner noise ([ADR 0015](docs/adr/0015-lighthouse-performance-gate.md)). HTML/JSON reports upload as a CI artifact; thresholds live in `frontend/lighthouserc.json` and the same command runs locally (`npx @lhci/cli autorun` from `frontend/`, after a build).
- A meta description tag on the app shell (`frontend/index.html`) — the Lighthouse SEO audit flagged its absence, and a description cannot be injected post-load.

### Fixed
- The `lighthouse` CI job's first run was noisy with warnings that suggested something was wrong even though the gate passed: LHCI's GitHub-status integration (enabled implicitly by the initial `temporary-public-storage` upload config) warned "GitHub token not set" for a feature this pipeline does not use — the `upload` block was dropped (the gate is the required `lighthouse` check; reports persist as the CI artifact), and `npx --loglevel=error` now suppresses the deprecation notices LHCI's transitive dependency tree (`uuid@8`, `glob@7`, `rimraf@2/3`) prints on every run.
- A pre-existing ESLint warning on the `frontend` job (`react-hooks/exhaustive-deps` on `genRef.current++` in the `useBacklogRoyale` cleanup, flagged since the hook's generation-counter approach landed) is now silenced with a scoped disable: the rule's suggested fix (copy the ref value into the cleanup) is wrong for a plain generation counter — the cleanup must read and persist the live value.
- The `lighthouse-reports` artifact never actually uploaded: `actions/upload-artifact` skips hidden (dot-)directories by default, so `frontend/.lighthouseci/` matched no files and the step only warned (`include-hidden-files: true` fixed it, and `if-no-files-found: error` turns a future missing-reports situation into a hard failure instead of a warning). The action was also bumped v5 → v7 to target Node 24 and silence the runner's Node 20 deprecation notice; the job now completes with zero warnings.

### Technical
- Updated frontend build image: node (26.9.0-alpine3.23 → 26.10.0-alpine3.23).
- Updated frontend dependencies: lucide-react (1.47.0 → 1.48.0).
- Updated frontend dev dependencies: @types/node (26.6.2 → 26.6.3), jsdom (30.1.0 → 30.1.1), typescript-eslint (8.70.0 → 8.70.1), vite (8.3.0 → 8.3.1), vitest (5.0.1 → 5.0.2).
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.6.

## [1.10.5] - 2026-09-26

### Added
- Added an explanation for dealers that they can AFK people

## [1.10.4] - 2026-09-25

### Fixed
- Room-name validation now counts Unicode characters, not bytes, on both sides of the wire. The server previously compared the byte length of the `room` query parameter against the 40-character cap, so a room name the join form accepted (its `maxLength` counts UTF-16 units) could be rejected with HTTP 400 — e.g. 40 "ä" are 40 characters but 80 bytes. Multibyte names at the limit are now accepted (`utf8.RuneCountInString`), with regression tests for the accepted and rejected multibyte paths.
- A persistently rejected WebSocket handshake is now surfaced instead of looping in silence: `useBacklogRoyale` previously showed an eternal "Reconnecting..." pill on any close, so a stale/invalid room link (server answers HTTP 400, the browser only surfaces a generic close) never told the user anything was wrong. Three consecutive closes without a `WELCOME` now switch the pill to a `connectionError` message (new `danger-soft`/`danger-strong` semantic tokens) — but the 3-second retry loop keeps running, since a failed-handshake streak is indistinguishable from a transient outage; a `WELCOME` clears the error and the counter resets on a room/name change.
- The header controls now follow the app's button language ([#131](https://github.com/j-stechmann/backlog-royale/issues/131)): the "Become Dealer"/"Go AFK" toggles and the copy-invite button previously used `rounded-lg` with no press feedback, no shadow, and a gray fill unlike every other button (`rounded-xl`, `active:scale-95`, bordered surface, `shadow-sm`). The toggles, copy-invite, and burger buttons are now outlined surface buttons matching the player-list's "Reveal Results" (`bg-surface` + `border-line`, hover to `border-accent`/`accent-text`, `rounded-xl`, `active:scale-95`), with active states keeping their tinted `*-soft` + `*/30` badge look, and the pill keeps its badge radius (`rounded-lg`). The shared `ThemeToggle` segmented control was re-chromed the same way (`rounded-xl` bordered surface, `rounded-lg` active segment; was `rounded-full` on gray fill) so it matches in both the header and the join screen. The toggles' hover text also switched to white, which breaks AA contrast in dark mode where `accent-strong`/`warn-strong` are *light* colors ([ADR 0009](docs/adr/0009-semantic-tokens-and-dark-theme.md)) — they now hover to `text-content-inverse`, correct in both themes. The Live/Reconnecting pill is now status-tinted like the other status badges: accent-soft with `border-accent/30` when connected, `bg-danger text-white` while reconnecting.
- The header no longer overflows horizontally on small vertical screens ([PR #132](https://github.com/j-stechmann/backlog-royale/pull/132)): it was a single fixed-height row with no truncation or wrapping, so the room ID (unbounded user input) plus the five control elements (~320 px) could not fit a 375 px phone and pushed the page wide. On screens below `sm` the controls now collapse into a burger menu (Menu/X icon) — an accessible dropdown (`aria-expanded`/`aria-controls`, closes on outside click, Escape, and after any action, with focus returned to the burger) with full-width, always-labeled rows for the AFK/Dealer toggles, the connection pill, the theme toggle, and copy-invite. The room ID truncates via `min-w-0`/`truncate`, and the room-name length is now enforced server-side (40 characters, HTTP 400 beyond that) so the join form's `maxLength` cap matches a real invariant instead of a frontend-only guard; the desktop (`sm:`) header is unchanged.
- No more layout shift when a round is revealed: the voting panel previously replaced the card grid with the (usually shorter) vote summary, so the panel, player list, and footer jumped upward on reveal and back on the next round. The voting panel now stacks its views (card grid, vote summary, dealer notice) in a single fixed-size panel shell with all layers in one CSS grid cell — the panel height is always the height of the tallest view, so nothing moves in any viewport, at any width. Views crossfade (300 ms, opacity + visibility so the outgoing view fades out instead of vanishing); hidden layers are kept non-interactive via `inert` and `aria-hidden`. The summary/dealer views are vertically centered inside the shell, without their own nested panel chrome — the shell is the panel. When the visible view changes (reveal, next round, dealer takeover), focus moves to that view's heading (`Voting Summary` / `You are the Dealer` / `Cast your vote`), so keyboard and screen-reader users keep their place instead of restarting from the top of the document; initial page load never steals focus. Also removed the summary's dead `animate-in` entrance classes (the `tw-animate-css` plugin was never installed, so they never compiled) and reserved scrollbar space via `scrollbar-gutter: stable` so shortening the page on reveal no longer causes a horizontal scrollbar jump on desktop.
- The footer (version label + Imprint/Privacy links) no longer scrolls over page content ([#126](https://github.com/j-stechmann/backlog-royale/issues/126)): it was `position: fixed` in the bottom-right corner, so cards and rows rendered underneath it while scrolling. It now sits in the normal document flow — every view (join screen, game, legal pages) is a flex column that pushes the footer to the viewport bottom on short pages and keeps it below the content on long ones. The wrappers use `min-h-dvh` (dynamic viewport height) instead of `min-h-screen`, so on mobile browsers with dynamic toolbars the footer stays within the visible viewport. Also fixed a stale "bottom-right corner" reference in the bug-reporting guide ([docs/CONTRIBUTING.md](docs/CONTRIBUTING.md)).

## [1.10.3] - 2026-09-22

### Technical
- Updated backend base image: alpine (3.24.1 → 3.24.2).
- Updated frontend build image: node (26.8.2-alpine3.23 → 26.9.0-alpine3.23).
- Updated frontend dependencies: lucide-react (1.45.0 → 1.47.0).
- Updated frontend dev dependencies: @types/node (26.5.1 → 26.6.2), autoprefixer (10.6.0 → 10.6.1), eslint (10.10.0 → 10.11.0), eslint-plugin-react-refresh (0.5.6 → 0.5.7), jsdom (30.0.1 → 30.1.0), vitest (5.0.0 → 5.0.1), plus transitive dev-dependency bumps (incl. @asamuzakjp/css-color 6.0.5 → 7.0.0, @asamuzakjp/dom-selector 8.3.2 → 9.2.0).
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.3.

## [1.10.2] - 2026-09-16

### Changed
- Dropped the human-approval requirement from `main` branch protection ([ADR 0014](docs/adr/0014-solo-maintainer-branch-protection.md)): with a solo maintainer, self-approval is impossible, so the gate could only ever be bypassed via admin merge (as happened for v1.10.1). `main` now enforces the same green CI checks as `develop` (strict, required for admins too) — production remains never updated automatically: auto-merge targets only `develop`, and `main` merges stay manual. ADRs 0010 and 0012 carry supersession notes; docs updated.

### Technical
- Updated frontend dependencies: react and react-dom (19.2.8 → 19.3.0), lucide-react (1.41.0 → 1.45.0).
- Updated frontend dev dependencies: vite (8.2.2 → 8.3.0), typescript-eslint (8.69.0 → 8.70.0), autoprefixer (10.5.5 → 10.5.6), @types/node (26.4.1 → 26.5.1), @types/react and @types/react-dom (19.2.x → 19.3.0).
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.2.

## [1.10.1] - 2026-09-08

### Technical
- Updated backend dependencies: golang.org/x/time (0.15.0 → 0.16.0).
- Updated backend Docker builder image: golang (1.27.0-alpine3.23 → 1.27.1-alpine3.23).
- Updated frontend dependencies: lucide-react (1.37.0 → 1.41.0).
- Updated frontend dev dependencies: vitest (4.1.11 → 5.0.0, major), eslint (10.9.1 → 10.10.0), typescript-eslint (8.68.0 → 8.69.0), globals (17.11.0 → 17.12.0), @types/node (26.4.0 → 26.4.1), @types/react-dom (19.2.5 → 19.2.7), autoprefixer (10.5.4 → 10.5.5), postcss (8.5.26 → 8.5.28), eslint-plugin-react-refresh (0.5.5 → 0.5.6). The vitest major update was manually reviewed and locally validated (full suite green) before merging, per the major-update policy.
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.10.1.

## [1.10.0] - 2026-09-05

### Documentation
- Added [ADR 0013](docs/adr/0013-hash-based-legal-pages.md) (hash-based legal pages, no router) and the Frontend architecture section on legal-page routing; documented the new components/hooks in the frontend file map, added the "Legal pages" feature to Features, noted self-hosters' legal-content responsibility in the self-hosting guide (including that retention figures in the bundled privacy policy are deployment-specific), marked ADR 0013 as Accepted in the ADR index, and updated both READMEs.
- Reorganized all project documentation into a `docs/` tree with a [documentation map](docs/README.md): product (`features`, `game-rules`, `faq`), architecture (`overview`, `backend`, `frontend`, `concurrency`, `security`, `limitations`), 12 Architecture Decision Records (`docs/adr/`), reference (`protocol`, `configuration`), guides (`getting-started`, `usage`, `self-hosting`), development (`setup`, `testing`, `standards`, `release-process`, `dependencies`), and operations (`ci-cd`, `logging`, `troubleshooting`).
- The former root `ARCHITECTURE.md`, `CONFIGURATION.md`, and `CONTRIBUTING.md` became redirects; `CONTRIBUTING.md` lives at `docs/CONTRIBUTING.md` (root remains recognized as redirect) and `AGENTS.md` now points agents at the `docs/` tree. Service READMEs link into `docs/`. The architecture content (concurrency model, identity/deduplication incl. `prevId` caveats, full WebSocket protocol, design decisions & trade-offs, deployment/CI, testing strategy, known limitations) is now split across the architecture pages and ADRs, with every claim verified against the current code.
- Corrected accuracy details surfaced by review: the log catalog now explains that a ghost client from a dropped unregister lingers until its outbound send buffer fills or the room self-destructs (the socket is already dead, so no read-pump cleanup follows), the protocol reference no longer calls rate-limited messages "silently dropped" — the server logs a warning, only the client gets no feedback — the `STATE` example no longer shows a `vote` field while `reveal` is `false`, the release history no longer attributes the Go 1.27 triangle alignment to v1.9.2 (v1.9.2 only bumped the Docker builder; the alignment is unreleased), the logging queries count the three "full, dropping" warnings plus the separate `room register channel full` close path, the CI docs classify `metadata-action@v6` as major-tag-pinned, the CSP shorthand includes `'self'` in `connect-src`, and the log-consumption example uses `docker compose logs` instead of a container name Compose does not create.
- Qualified the multi-tab coexistence guarantee, which was overstated: coexistence (no `prevId` sent) holds for tabs reaching a room via its URL (auto-join) or via reconnects, but `joinRoom` sets `prevIdToEvict` on any form-join, so a second tab that opens the plain URL and submits the join form still forwards the shared localStorage ID and evicts the first tab's live connection (which reconnects fresh). Documented in the FAQ, frontend/backend architecture pages, Features, ADR 0008 (now records the form-join sharp edge under Consequences), Development setup pitfalls, and Troubleshooting.
- Corrected the ping direction in the self-hosting guide and protocol reference: the **server** sends pings every 54 s and enforces the 60 s pong-refreshed read deadline; browsers only answer pongs and cannot originate WebSocket pings. The nginx `proxy_read_timeout` advice is unchanged.

### Added
- **Legal pages**: an Imprint and a Privacy Policy are now built into the app, reachable at `/#/imprint` and `/#/privacy` via hash routing (no router dependency, [ADR 0013](docs/adr/0013-hash-based-legal-pages.md)). The bottom-right version label became a footer with Imprint/Privacy links that open in a new tab (origin-absolute and query-free, so opening them from an in-game tab cannot auto-join the room as a duplicate player); legal pages have a "Back" link, and `joinRoom` now strips the URL fragment so a leftover hash cannot re-cover the game after joining.
- **Automated dependency merging**: Dependabot now opens weekly, grouped PRs (minor+patch per ecosystem) against `develop` and auto-merges them once CI is green; major bumps and all PRs targeting `main` always require manual review. Configured via `.github/dependabot.yml` and `.github/workflows/dependabot-auto-merge.yml`, plus branch protection: `develop` requires green CI checks; the same checks gate `main` (as of [ADR 0014], the human-approval requirement was dropped — solo maintainer; production is still never updated automatically).
- Docker build smoke-test job in CI (`docker`: builds both images without pushing) so base-image updates are validated before they can merge into `develop`.

### Changed
- Aligned the Go version triangle: `backend/go.mod` (1.26.1 → 1.27.0) and CI (`go-version: 1.27.x`) now match the backend Dockerfile builder (`golang:1.27.0-alpine3.23`); README prerequisites updated to Go 1.27. Dependabot is configured to ignore all version updates (major/minor/patch) of the go.mod `go` directive — including patch bumps triggered by a dependency's own `go` directive requirement, which would otherwise auto-merge and make builds silently download a newer toolchain via `GOTOOLCHAIN=auto` — so CI and the Dockerfile never fall out of sync again.
- Replaced Dependabot's daily per-package PR flood with a weekly schedule grouped into one minor+patch PR per ecosystem (npm split production/development, Go, Docker frontend/backend, GitHub Actions), limited to 10 open PRs; security updates remain immediate and individual.
- `golang.org/x/time` is now declared as a direct dependency in `backend/go.mod` (it is imported by `main.go`/`client.go`); `go mod tidy` dropped its incorrect `// indirect` marker.
- Updated `frontend/package-lock.json` to fix `nanoid` < 3.3.18 (GHSA-2v37-7h3g-55p8, high severity, via postcss).
- Pinned all Dockerfile base images to specific versions (golang 1.27.0-alpine3.23, node 26.7.0-alpine3.23, alpine 3.23.5, nginx-unprivileged 1.31.4-alpine3.24) for reproducible builds; floating tags like `alpine:latest` and `nginx:alpine` can no longer drift.
- Containers now run as non-root: the backend uses a dedicated `appuser`, and the frontend uses `nginxinc/nginx-unprivileged`. The frontend container now listens on port 8080 instead of 80; `docker-compose.yml` maps it to host port 8081.
- Switched frontend Docker build and local setup instructions from `npm install` to `npm ci` so builds are locked to `package-lock.json`.

### Removed
- Deleted an untracked empty `package-lock.json` from the local working tree (the file was never committed to the repository).

## [1.9.2] - 2026-08-30

### Technical
- Updated backend base image: golang (1.26.6-alpine → 1.27.0-alpine).
- Updated frontend dependencies: lucide-react (1.32.0 → 1.33.0).
- Updated frontend dev dependencies: @vitejs/plugin-react (6.0.5 → 6.1.0), vitest (4.1.10 → 4.1.11), eslint (10.8.1 → 10.9.0), vite (8.2.1 → 8.2.2).
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.9.2.

## [1.9.1] - 2026-08-21

### Fixed
- Eliminated a flake in the backend `TestEvictClient` test. The test queued 2 register and 3 broadcast messages into buffered channels before `Room.Run()` processed any; since `select` picks ready cases pseudo-randomly, a broadcast could be handled before the registers, causing `broadcastStateLocked` to send nothing and the `len(r.clients) == 0` check to close the room immediately (timing out the wait condition at `room_test.go:462`). The test now waits for each client's initial broadcast after registering — the same pattern already used in `TestEvictNonExistentClient` — before sending any action messages. Verified with 50 repeated runs under `-race`.

### Technical
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.9.1.

## [1.9.0] - 2026-08-21

### Added
- **Dark theme** with three modes — light, dark, and system (follows the OS `prefers-color-scheme`). The choice is persisted in `localStorage` under `backlog_royale_theme` and applied via a `.dark` class on `<html>`. An inline pre-paint script in `index.html` prevents a flash of the wrong theme on reload. A 3-state segmented toggle (Sun/Moon/Monitor) is available in the header and on the join screen.

### Changed
- Refactored the frontend styling from hardcoded Tailwind color utilities to a set of 22 semantic CSS color tokens (`base`, `surface`, `line`, `content`, `accent`, `warn`, `ok`, etc.) defined via Tailwind v4 `@theme inline` with `:root`/`.dark` overrides. Components consume semantic utilities (`bg-surface`, `text-content`, `border-line`, …) instead of raw palette colors, so dark mode is a single `.dark` variable block.
- Split `accent` into `accent` (button backgrounds, blue-600 in both themes) and `accent-text` (on-surface blue text/icons, blue-600/blue-400) to keep WCAG AA contrast in both modes. Added `accent-strong` (blue-700/blue-300) for hover backgrounds and status-panel headings.
- Vote-band colors in `src/utils/theme.ts` (emerald/blue/rose/gray) now include `dark:` variants per field; band backgrounds use `-900` (not `-950`) so the hue encoding stays visible on the dark surface.
- Inverted the "voted" checkmark to a dark glyph (`text-emerald-950`) on the green pill for WCAG AA compliance in both light and dark mode (was white-on-green-500 at 2.28:1; the earlier `text-content` fix only held in light mode and regressed in dark).
- `body` background now uses `var(--bg)` (raw token) instead of a hardcoded `#f9fafb`, and `App.tsx` uses `bg-base`.
- The sonner `<Toaster>` moved from `main.tsx` into `App.tsx` so it receives the current `theme` prop (light/dark/system); `position="top-center"` and `richColors` are preserved.

### Fixed
- Fixed players not being properly removed from a room when switching to a different room. The frontend now uses a connection-generation counter so that stale WebSocket `onclose` handlers from a previous room are ignored entirely (no spurious reconnects, no flicker, no orphaned sockets). The backend supports an optional `prevId` query parameter on the `/ws` endpoint; when provided, the server looks up the client's previous connection via a global client-ID-to-room index and evicts it from whichever room it is still in, providing server-side validation independent of client-side cleanup.
- Fixed a regression where opening a second browser tab for the same room evicted the first tab's live connection. `useGameState` now only forwards `prevId` when an actual room switch occurs (tracked via a `prevIdToEvict` state field cleared on welcome); reconnects within the same room and additional tabs in the same room no longer send the shared localStorage ID, so coexisting tabs keep their vote/dealer state.
- Corrected the "AFK" and "Become Dealer" header buttons whose `hover:` classes were identical to their base classes (no visible hover effect). Active states now darken to `accent-strong`/`warn-strong` with white text; inactive states dim to `surface-3/80`.
- Replaced zero-contrast `border-accent-soft`/`border-warn-soft` borders (drawn on matching `*-soft` backgrounds) with `border-accent/30`/`border-warn/30` in `PlayerList` and `VotingPanel` so the borders are actually visible.
- Vote summary cards now tie-break by `CARD_VALUES` index, so cards with equal counts appear in the same order as on the voting screen instead of arbitrary insertion order.

### Technical
- Added a global `clientID → *Room` index in the backend Hub (`Hub.index` / `Hub.idxMu`) with `Associate`/`Disassociate`/`EvictClient` methods. The index is maintained on client register, unregister, evict, and the `broadcastStateLocked` slow-client default path.
- Added a per-room `evict` channel (buffered, 64) consumed by `Room.Run()` to remove a client by ID, mirroring the existing `unregister` handler's lock-release-before-`broadcastState` ordering.
- Hardened all Room channels (`register`, `unregister`, `broadcast`, `evict`) with buffers and non-blocking sends in `readPump` / `serveWs` to prevent goroutine leaks when a room's `Run()` goroutine exits while clients are still connected.
- `readPump`'s non-blocking send to `room.broadcast` now logs a warning when the channel is full (previously dropped client actions such as VOTE silently), matching the logging already present in `EvictClient` and `serveWs`.
- `readPump`'s non-blocking send to `room.unregister` now logs a warning when the channel is full, matching the parity logging already present in `broadcast` and `EvictClient`. Previously a dropped unregister would silently leak a ghost client in `r.clients`, preventing `Room.Run` from exiting on a mass disconnect that exceeds the 64-slot buffer.
- Replaced the frontend `useBacklogRoyale` hook's implicit close/reconnect logic with a monotonic generation counter (`genRef`) captured per-socket. Cleanup increments the counter; stale `onclose` handlers compare and bail early. This is safe under React 19 StrictMode double-mounting.
- `prevId` is kept in a ref (not a `useCallback` dependency) so that receiving a WELCOME message (which updates the stored ID) does not trigger a redundant reconnect.
- Consolidated the previously-identical `subtle` and `muted` tokens into a single `muted` token (22 semantic tokens, down from 23); all `text-subtle`/`placeholder:text-subtle` usages now use `muted`.
- Extracted the duplicated `THEME_OPTIONS` array and toggle markup from `Header.tsx` and `JoinView.tsx` into a shared `src/components/ThemeToggle.tsx`. The toggle uses `role="group"` + `aria-pressed` buttons (plain-button semantics) rather than a `role="radiogroup"` that lacked the corresponding arrow-key keyboard pattern.
- Added `src/hooks/useTheme.ts` (matchMedia subscription effect + `.dark` class-application effect) with `useTheme.test.ts` covering default/system mode, localStorage override, invalid-value normalization, OS-change reactivity (system mode only), class application, and persistence.
- Rewrote `src/utils/theme.test.ts` to use a `classesOf()` set-membership helper and assert all six fields per band (text/bg/border/ring/shadow/hoverBorder).
- `Logo.tsx` now uses inline `style={{ fill: 'var(--surface)' }}` (raw tokens, since `@theme inline` does not emit `--color-*` to `:root`) for theme-aware card chrome; crown and jewels remain fixed brand colors.
- Added `surface-3` (lifted/inactive), `surface-inverse` (tooltip), `surface-highlight` (toggle active segment), `mid-text`, `content-soft`, `accent-text`, `accent-strong`, `warn-strong`, `glass` tokens. Renamed the glassmorphism border token to `glass` (utility `border-glass`).
- Added backend eviction tests (`TestEvictClient`, `TestEvictNonExistentClient`, `TestEvictLastClientClosesRoom`) and a `waitForCondition` test helper with `r.mu`-locked polling.
- Updated the frontend `MockWebSocket` test double to track all instances, set `readyState = CLOSED` on `close()`, expose `WebSocket.OPEN`/`WebSocket.CLOSED` statics, and fire `onclose` synchronously for deterministic test ordering. Added tests for room switching, same-props rerender, unintentional-close reconnect, and `sendAction` targeting the new socket.
- Updated `TestReconnectDeduplication` to use broadcast-signal-based waiting instead of a fixed sleep + unlocked `r.clients` read, fixing a latent data race under `-race`.
- `TestReconnectDeduplication` no longer uses a misleading empty `default` branch with a "drain and re-check" comment; the closed-channel check now blocks with a timeout and a clear comment explaining the closed-and-empty invariant.
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.9.0.

### Notes
- `public/favicon.svg` is intentionally left light/brand-colored (favicons don't theme at runtime).
- The amber-700 crown stroke in the logo may appear low-contrast in dark mode; tracked as a known cosmetic item.

## [1.8.1] - 2026-08-20

### Technical
- Updated frontend dev dependencies: eslint-plugin-react-refresh (0.5.3 → 0.5.4), globals (17.9.0 → 17.11.0), typescript-eslint (8.66.0 → 8.67.0).
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.8.1.

## [1.8.0] - 2026-08-20

### Added
- Display the app version (from `frontend/package.json`) as a small, unobtrusive label in the bottom-right corner of the frontend, shown on all views including the Join screen.

## [1.7.3] - 2026-08-17

### Technical
- Updated backend base image: golang (1.26.5-alpine → 1.26.6-alpine).
- Updated frontend dependencies: lucide-react (1.30.0 → 1.31.0), sonner (2.0.7 → 2.0.8).
- Updated frontend dev dependencies: @types/node (26.1.2 → 26.2.0), eslint (10.8.0 → 10.8.1), @testing-library/jest-dom (7.0.0 → 7.0.1).
- Bumped `frontend/package.json` and `frontend/package-lock.json` version to 1.7.3 (catch-up after v1.7.2 omitted the bump).

## [1.7.2] - 2026-08-10

### Technical
- Updated frontend dependencies: lucide-react (1.28.0 → 1.30.0).
- Updated frontend dev dependencies: vite (8.2.0 → 8.2.1), postcss (8.5.25 → 8.5.26).

## [1.7.1] - 2026-08-04

### Security
- Resolved 5 open and 2 auto-dismissed Dependabot security alerts in `frontend/package-lock.json` by upgrading transitive dependencies through their direct dependents:
  - **undici** now resolves to 8.10.0 (via `jsdom` 29.1.1 → 30.0.1), fixing the open alerts for undici < 7.29.0 (CVE-2026-6733, CVE-2026-6734, CVE-2026-9678, CVE-2026-9679, CVE-2026-12151).
  - **brace-expansion** now resolves to 5.0.9 (via `eslint` 10.7.0 → 10.8.0 → `minimatch` 10.2.6), fixing the auto-dismissed alerts for brace-expansion < 5.0.9 (CVE-2026-14257, CVE-2026-69152).
- No direct `package.json` security overrides required; vulnerabilities were cleared by accepting Dependabot's direct-dependency bumps.

### Technical
- Updated GitHub Actions: docker/login-action (4.5.2 → 4.6.0).
- Updated frontend dependencies: @types/react-dom (19.2.3 → 19.2.4), @emnapi/runtime (1.11.2 → 1.11.3).
- Updated frontend dev dependencies: eslint (10.7.0 → 10.8.0), globals (17.7.0 → 17.8.0), jsdom (29.1.1 → 30.0.1).
- Bumped CI Node version to 26 and updated README prerequisites to "Node.js 26+", aligning local development and CI with the existing `node:26-alpine` frontend Docker image and the Node engine requirement of jsdom 30.

## [1.7.0] - 2026-08-04

### Added
- "A" (Abstain) card allowing players to formally opt out of a vote. The abstain vote is rendered with a Ban icon, counts toward the voting-progress total, and appears in the vote summary distribution alongside the other cards.

### Technical
- Centralized the abstain card sentinel as `ABSTAIN_VALUE` in `frontend/src/constants.ts`, replacing inline `'A'` literals in `Card.tsx`, `CardFace.tsx`, and `theme.ts`.
- Tightened the `VoteSummary` abstain test to assert exact Ban-icon and aggregate-count values, and added a `getTheme('A')` test pinning the gray theme.
- Added a backend test (`TestAbstainVoteCountsAsVoted`) asserting that an abstain vote sets `HasVoted: true` in the broadcast state and stays hidden before reveal.
- Removed the unused `sharedClassName` prop from `CardFace` and added a trailing newline.

## [1.6.1] - 2026-08-02

### Technical
- Extended CI workflow (`.github/workflows/ci.yml`) to trigger on pushes to and pull requests against `develop`, in addition to `main`. This aligns CI with the Git Flow model where `develop` is the integration branch for features and dependency bumps.
- Updated GitHub Actions: docker/login-action (4 → 4.5.2).
- Updated frontend dependencies: react (19.2.7 → 19.2.8), react-dom (19.2.7 → 19.2.8), lucide-react (1.25.0 → 1.28.0).
- Updated frontend dev dependencies: @vitejs/plugin-react (6.0.3 → 6.0.5), postcss (8.5.21 → 8.5.25).

## [1.6.0] - 2026-08-02

### Added
- When no dealer is present in a room, any non-AFK player can reveal the round results and start the next round. AFK users are still excluded from managing rounds, and when a dealer is present the management controls remain dealer-exclusive.

## [1.5.3] - 2026-07-21

### Technical
- Updated frontend dependencies: lucide-react (1.24.0 → 1.25.0), typescript-eslint (8.64.0 → 8.65.0), @testing-library/jest-dom (6.9.1 → 7.0.0), postcss (8.5.19 → 8.5.21).

## [1.5.2] - 2026-07-16

### Technical
- Updated GitHub Actions: actions/setup-node (6 → 7), actions/setup-go (6 → 7).
- Updated frontend dev dependencies: @types/node (25.9.5 → 26.1.1), vite (8.1.4 → 8.1.5), @tailwindcss/postcss (4.3.2 → 4.3.3), autoprefixer (10.5.2 → 10.5.4).

## [1.5.1] - 2026-07-13

### Security
- Resolved Dependabot security alerts in frontend by updating vulnerable transitive dev dependencies within their declared ranges: undici (7.25.0 → 7.28.0, fixes SOCKS5 ProxyAgent TLS bypass, HTTP header injection via Set-Cookie, cross-origin request routing, response queue poisoning, SameSite downgrade, and shared cache whitespace bypass), @babel/core (7.29.0 → 7.29.7, fixes arbitrary file read via sourceMappingURL comment), brace-expansion (5.0.5 → 5.0.7, fixes large numeric range DoS protection bypass), and vite (8.0.12 → 8.1.4, fixes NTLMv2 hash disclosure via UNC path and `server.fs.deny` bypass on Windows). No direct dependencies or `package.json` changes required.

## [1.5.0] - 2026-06-09

### Changed
- The vote summary (distribution of points) is now shown to all players after the dealer reveals the round, not just to the dealer.

## [1.4.2] - 2026-06-02

### Fixed
- Fixed Dependabot configuration by removing redundant root Docker entry.
- Synchronized frontend `package-lock.json` version with `package.json`.

## [1.4.1] - 2026-06-02

### Changed
- Dependabot update frequency increased from weekly to daily.

## [1.4.0] - 2026-06-02

### Changed
- Improved dealer's vote summary with a more readable horizontal layout (e.g., "3 × [Card]") to reduce eye movement.

## [1.3.0] - 2026-05-31

### Technical
- Updated frontend dependencies: react (19.2.6), react-dom (19.2.6), @types/react (19.2.15), tailwindcss (4.3.0), vite (8.0.12), @tailwindcss/postcss (4.3.0), typescript-eslint (8.60.0).
- Updated backend dependencies: golang Docker image (1.26.3-alpine).
- Updated frontend Docker image: node (26-alpine).

### Documentation
- Implemented Git Flow guidelines and AI agent instructions.

## [1.2.0] - 2026-05-05

### Added
- Documentation specifying Git Flow usage and requirements for documentation updates.
- `AGENTS.md` file with guidelines for AI agents.

### Changed
- Updated `CONTRIBUTING.md` and `README.md` to reflect Git Flow branching model.

### Fixed
- Prevented dealer from un-afking other players.
- Synchronized AFK button animation and styling with voted cards.

## [1.1.0] - 2026-05-05

### Added
- Server-side ID generation for improved security.
- Rate limiting for WebSocket connections.

## [1.0.0] - 2026-05-05

### Added
- Vote summary component for the dealer to see a breakdown of votes.

## [0.9.1] - 2026-05-05

### Technical
- Modularized frontend code by extracting hooks and components.
- Cleaned up backend state management for better stability.

## [0.9.0] - 2026-05-05

### Added
- AFK mode allowing players to temporarily opt-out of voting.
- Dealer ability to toggle AFK status for any player via the UI.

### Changed
- Extracted `UserStatus` component for better player list management.
- Improved layout stability in the participant list.

## [0.8.1] - 2026-05-05

### Changed
- Renamed "Participants" to "Players" in the UI.
- Removed scroll height limit from the player list container.

## [0.8.0] - 2026-05-05

### Added
- Dealer role with management capabilities and UI notifications.

### Technical
- Major frontend dependency upgrades: React 19, Vite 8, ESLint 10, Tailwind CSS 4.
- Updated Node.js to 25-alpine and Go to 1.26.2-alpine in Docker builds.
- Integrated Dependabot for automated dependency management.

## [0.7.0] - 2026-04-21

### Added
- Alphabetical sorting (case-insensitive) for participants in the room state.

## [0.6.0] - 2026-04-21

### Added
- Persistent user IDs via localStorage and server-side connection deduplication.

## [0.1.0] - 2026-04-21

### Added
- Initial implementation of real-time multi-room Scrum Poker application.
- Docker support for both frontend and backend.
- Comprehensive project documentation.
- Custom branding with new logo and favicon.
- "Backlog Royale" rebranding.

### Changed
- Major UI overhaul: playing card style cards, consolidated voting controls, and improved layouts.
- Replaced browser alerts with modern toast notifications (sonner).
- Improved mobile responsiveness for header separators.

### Fixed
- Issue where selected cards were not resetting between rounds.
- Properly ignored binaries in Go backend.

### Technical
- Updated Go module path to `github.com/j-stechmann/backlog-royale`.
- Switched license to GPLv2.
