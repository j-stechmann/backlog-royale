# 0018. Client-side practice-table tutorial

**Status:** Proposed
**Date:** 2026-12-28

## Context

New users need to learn the round flow and the parts that depend on role and presence: voting, revealing, the dealer-free fallback, becoming dealer, going AFK, and how a dealer manages AFK players. A coach-mark tour over the live room cannot reliably show these states: the live room may have no dealer, other participants' actions can change the state mid-tour, and asking a newcomer to become dealer or go AFK would change the real room for everyone. Screenshots or a re-created mock would drift from the real card, voting, and player-list visuals.

## Decision

Ship a self-contained **practice table** built from production components and a local reducer:

- The tutorial renders the real `VotingPanel`, `PlayerList`, `Card`, `VoteSummary`, card-back/card-front artwork, and the shared `Header`/`MobileNav` with its `AfkToggle`/`DealerToggle` controls against fictional players. The role toggles stay in the header on desktop and in the shared mobile drawer on narrow screens, not in a tutorial-only panel; each step enables only the toggles it needs so off-script role changes cannot hide or disable the task target; the header keeps the Backlog Royale branding and reuses the room-indicator slot instead of inventing a tutorial badge. Only the guide card, task/footer panel, and practice-table wiring are tutorial-specific.
- Lessons are grouped by role into contiguous blocks: Player (welcome, vote, reveal results, start the next round), Dealer (take the seat, run a round, manage players AFK), AFK (go AFK and return), plus a recap. The Player block uses no dealer fixtures and its lesson copy does not mention dealers; the shared header keeps the Dealer toggle visible but disabled until the Dealer block, which introduces the concept and teaches becoming dealer before running a dealer round.
- The guide is the visual focus (prominent card, large heading, full-strength body copy). Lesson copy is try-first: it states only the basic setup, sends the learner to try the action, then reports the result in the completed state and surfaces any unintuitive consequence as a **Worth knowing** line (never before the attempt). The current task lives in a persistent footer strip that reads “Your turn” and switches to a green “Task complete” state with that feedback and insight. Only the exact control or control group the task asks for pulses with an accent outline (each eligible card, the Reveal Results and Next Round buttons, the relevant role toggle, the per-row coffee controls, or Return to Game); after completion, the controls that remain and have a complete state (the Reveal Results and Next Round buttons and the relevant role toggle) turn green, while the voting cards and per-row coffee controls stop pulsing. Targets below the fold scroll into view when their step opens.
- A pure client-side reducer in `src/tutorial/practiceRoom.ts` models the small rule set needed for fixed scenarios. It never opens a WebSocket, never calls `sendAction`, and is not authoritative for the live game; each step starts from a known fixture so skipped interactions cannot break later lessons.
- Steps offer a “Your turn” task with live feedback, but Next/Back are never gated and a reset control restores the current fixture. Task completion tracks the live practice state rather than latching, so undoing the action (stepping down, returning from AFK, starting the next round) returns the strip to “Your turn” and re-arms its cue. The bottom guide/task panel is height-capped on narrow or short viewports, with its content scrolling internally while the Back/Next row stays pinned.
- The tour uses the existing Radix Dialog dependency as a full-screen modal with focus trapping, focus restoration, Escape dismissal, and safe-area padding.
- The tour is **strictly opt-in**: it never opens automatically and stores no first-run flag. Users start it from **New here? Take the tour** on the join screen (so they can run it before joining and see the project introduction first) or from the in-game **How to play** control in the header toolbar and mobile drawer. When opened from a live room, the client pauses by sending an explicit `LEAVE` action so the server removes the participant immediately, waits for the server's `LEFT` acknowledgement before the socket closes, and reconnects fresh when the tour closes (a `prevId` fallback evicts the last server-assigned ID only when the leave could not be acknowledged, see [ADR 0020](0020-explicit-leave-action.md)); the exit controls relabel to **Skip and return to room** / **Finish and return to room** in that case. Opened from the join screen, no connection exists and the labels stay **Skip tour** / **Finish**. Closing the tour returns focus to the opener when it is still present, or to the visible join-screen tour button, desktop **How to play** control, or mobile menu trigger when no opener had focus or the viewport crossed the `lg` breakpoint. The dialog is rendered independently of the legal-page route branches, so a hash-route change while the tour is open cannot unmount it without running its close path; it stays open until the user closes it, then resumes any paused room connection and does not reopen on returning to the app route.

## Alternatives

- **Coach marks over the live room:** contextual, but cannot guarantee dealer-present, dealer-free, or AFK states without mutating the real room; also brittle against other players' actions.
- **Screenshots or a separate mock UI:** simpler to lay out, but duplicates card/chrome/animation logic and drifts from the real game visuals.
- **A server-side demo room:** keeps one rules implementation, but adds backend/protocol surface and network dependency for a feature that should work before joining.
- **Gating Next until the task is done:** stronger enforcement, but traps keyboard, touch, or confused users; optional tasks with immediate feedback are enough.

## Consequences

- **Good:** nothing the learner does affects a live room's round state; visuals stay in sync because production components are reused; works before joining, from an auto-joined direct-link room (leaving and rejoining it), and on mobile; the only backend/protocol addition is the small `LEAVE` action ([ADR 0020](0020-explicit-leave-action.md)).
- **Bad / accepted:** the practice reducer duplicates a small subset of round rules for teaching and must be updated if those rules change; the fixture-based lessons are not a free-form game simulator. Leaving the room during the tour means the participant's vote is dropped and the dealer seat is vacated if they held it, so returning creates a fresh participant identity instead of restoring their prior role or vote. The dealer AFK action in the real player list had to become reachable by keyboard focus and on hover-less (touch) devices so the lesson matches what those users can actually do.
- **Privacy/docs:** because the tour is opt-in and keeps no first-run flag, it adds no browser-storage entry or privacy-policy disclosure.

## References

- `frontend/src/components/TutorialDialog.tsx`, `TutorialPractice.tsx`, `frontend/src/tutorial/`
- `frontend/src/hooks/useTutorial.ts`
- [Frontend architecture](../architecture/frontend.md)
- [Game rules](../product/game-rules.md)
- [ADR 0019 — Desktop header breakpoint at `lg`](0019-desktop-header-breakpoint-lg.md)
