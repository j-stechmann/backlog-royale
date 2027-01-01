# Usage Guide

How to run a story-pointing session with Backlog Royale. This is the player/facilitator-facing view; the rules behind each screen are in [Game rules](../product/game-rules.md).

## Joining

1. Open the app. You'll see the join screen with two fields: **Room Name** and **Your Display Name**.
2. If you followed a shared link, the room name is already filled in — just enter your name.
3. Click **Start Voting**. Your display name is remembered for next time (one-click rejoin).

Anyone with the same room name ends up in the same session — the room name is the invitation.

### Interactive tour (optional)

The tutorial never opens by itself. To run it before joining, click **New here? Take the tour** on the join screen; it can also be opened at any time from **How to play** in the header (in the burger menu on phones), including from a room you have already joined. Opening it from a live room removes you from that room while you take the tour — your row disappears for everyone else — and closing it automatically returns you to the room; in that case the exit controls read **Skip and return to room** and **Finish and return to room**.

Its practice table uses fictional players and the real game visuals, so you can click cards, reveal results, start a new round, become dealer, and go AFK without touching the live room's state. It covers the normal flow with and without a dealer and what changes when you take the dealer seat or go AFK. Lessons are grouped by role — **Player**, then **Dealer**, then **AFK**, then a recap — with dealer mechanics introduced only when the Dealer block starts. The practice header keeps the Backlog Royale branding, room indicator, and the same AFK/Dealer controls used in the game header; toggles unrelated to the current lesson are disabled so the step’s target stays reachable. When a step has something to try, a strip above the footer shows **Your turn** with the instruction and the exact control(s) to use get a pulsing outline; once done, it switches to a green **Task complete** message that reports the result. Lessons with a surprising consequence add a **Worth knowing** note at that point, so the explanation follows the experience instead of preceding it. Use **Next** / **Back** to move through the ten short steps, **Skip tour** to close it, or **Reset** to restore the current step's setup; if you start a new round early in a reveal lesson, fictional players sent AFK return to the game (unless AFK in that lesson's fixture) and the scenario votes are re-seeded from the fixture so the lesson stays completable, while the **Start the next round** lesson clears the votes.

## The room at a glance

- **Header:** room name, copy-invite button (share the link with teammates), your AFK/Dealer toggles, a connection indicator (`Live` / `Reconnecting...`), the theme toggle, and **How to play** (reopens the tour). On phones the controls live behind the burger menu (top right); long room names are truncated.
- **Voting area (center):** the card grid, or one of the special panels depending on your role and the round phase.
- **Player list (bottom):** everyone in the room with their status; full-width round controls at the top (for whoever can manage the round), with voting progress in the `Reveal Results (N/M)` button label.

## Voting

Click any card to vote: **1, 2, 3, 5, 8, 13, 21**, **?** (no idea), or **A** (formally abstain). A small `?` at the end of the voting prompt opens a quick card guide on hover, focus, or tap; it explains choosing story points by number, `?` for questions, `⊘` for abstaining, and changing your vote until results are revealed. Click or tap it to pin it open, and click or tap again to close. Your card lifts and locks in; everyone sees that you voted (a crown card back with a subtle bounce) but not *what* you picked. You can change your vote any time before the reveal.

Cards are color-banded by size — small estimates are green, mid ones blue, large ones rose, and the oddball cards are gray — so the revealed distribution reads at a glance.

## Revealing and the next round

- **Reveal Results** (eye icon) shows everyone's votes at once. Voting locks visually; the summary replaces the card grid as a distribution (`3 × 5`, `1 × 8`, …).
- **Next Round** (reset icon) clears all votes and returns everyone to the card grid.
- Who can do this: the **dealer**, or — when no dealer exists — **any player who isn't AFK**. The buttons appear in the player-list header for whoever is authorized; the Reveal button shows the voting progress as `Reveal Results (N/M)` and is enabled once every player has voted.

## The dealer

Click **Become Dealer** to facilitate: you'll see the voting progress and the Reveal/Next-Round controls, but you don't vote — the dealer deliberately sits out the estimation to avoid anchoring the team. Anyone can take the seat (the previous dealer is demoted automatically). Step down the same way, or just go AFK / leave; the seat vacates itself.

When the dealer leaves or a room starts dealer-free, the fallback kicks in automatically: non-AFK players manage the round themselves.

## Going AFK

**Go AFK** (coffee icon) steps you out: your vote is cleared, you're excluded from the progress count and from round management, and you show as a coffee cup. Only **you** can return — click **Return to Game**. The dealer can send *you* AFK with the coffee control over your row (on hover or keyboard focus; always visible on touch-capable devices, including hybrid touchscreen laptops), but can never pull you back in; nobody can be forced back into a vote.

## Tips for facilitators

- **Reveal on everyone's vote:** the Reveal button enables when it shows `N/M` with `N = M` — wait for it to avoid cutting off slow voters.
- **Discuss outliers, not the average:** the summary is deliberately a distribution. A `1` next to a `21` is where the interesting conversation is.
- **Use "?" productively:** a cluster of "?" usually means the story needs to be split or clarified before it can be pointed.
- **Abstain counts:** "A" keeps the round honest when someone must recuse themselves (e.g. they'll work on the story).

## Theme and accessibility

The theme toggle (sun/moon/monitor) switches between light, dark, and follow-the-OS. Your choice is remembered across sessions and applied before first paint (no flash on reload). The same toggle lives on the join screen, so you can set it before joining.

## Leaving

Just close the tab. Your row disappears for everyone immediately (or within a minute on an abrupt network loss, when the server's keepalive notices). Your room state — the votes of everyone else — is unaffected. Rooms themselves vanish once the last person leaves.