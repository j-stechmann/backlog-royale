import type { ReactNode } from 'react';
import { ROLES } from '../constants';
import type { User } from '../hooks/useBacklogRoyale';
import { getSelf, YOU_ID } from './practiceRoom';
import type { PracticeState } from './practiceRoom';

export type TutorialFocusTarget =
  | 'cards'
  | 'reveal'
  | 'reset'
  | 'dealer-toggle'
  | 'afk-toggle'
  | 'dealer-actions'
  | 'return'
  | 'next';

export type TutorialRoleToggle = 'afk' | 'dealer';

export interface TutorialTask {
  prompt: string;
  /**
   * Prompt shown below the desktop breakpoint when the target control lives
   * in the mobile menu drawer instead of the header.
   */
  mobilePrompt?: string;
  feedback?: string;
  /** Shown only after the task is done: the surprising follow-up to point out. */
  insight?: string;
  isComplete: (state: PracticeState) => boolean;
}

export interface TutorialStep {
  id: string;
  chapter: string;
  title: string;
  body: ReactNode;
  /** Alternative body copy shown below the desktop breakpoint. */
  mobileBody?: ReactNode;
  task?: TutorialTask;
  /** The exact control or control group the current task asks for. */
  focus?: TutorialFocusTarget;
  /**
   * Header role toggles that stay interactive on this step. Other toggles are
   * disabled so an off-script role change cannot hide or disable the task
   * target (for example stepping down as dealer during the dealer-run lesson).
   */
  roleToggles: readonly TutorialRoleToggle[];
  fixture: PracticeState;
}

const player = (id: string, name: string, vote?: string): User => ({
  id,
  name,
  role: ROLES.PLAYER,
  hasVoted: vote !== undefined,
  vote,
});

// A dealer never votes, but a fixture dealer can carry a latent vote for the
// case where the learner takes the seat and demotes them to a player: after a
// practice-table reset, reseedFixtureVotes uses it so the fictional player can
// still contribute to a reveal.
const dealer = (id: string, name: string, vote?: string): User => ({
  id,
  name,
  role: ROLES.DEALER,
  hasVoted: false,
  vote,
});

const afk = (id: string, name: string): User => ({
  id,
  name,
  role: ROLES.AFK,
  hasVoted: false,
});

const fixture = (
  users: User[],
  overrides: Partial<PracticeState> = {}
): PracticeState => ({
  users,
  reveal: false,
  round: 0,
  ...overrides,
});

const playerYou = (vote?: string): User => player(YOU_ID, 'You', vote);
const dealerYou = (): User => dealer(YOU_ID, 'You');
const afkYou = (): User => afk(YOU_ID, 'You');

const selfIsDealer = (state: PracticeState) =>
  getSelf(state)?.role === ROLES.DEALER;

const selfIsAFK = (state: PracticeState) => getSelf(state)?.role === ROLES.AFK;

// The Dealer and AFK fixture already has one participant AFK, so the task must
// only complete when someone who was not AFK in the fixture is sent AFK.
const dealerAfkFixture = fixture([
  dealerYou(),
  player('alex', 'Alex', '5'),
  player('priya', 'Priya', '8'),
  player('sam', 'Sam', '8'),
  afk('morgan', 'Morgan'),
]);
const dealerAfkFixtureAfkIds = new Set(
  dealerAfkFixture.users
    .filter((user) => user.role === ROLES.AFK)
    .map((user) => user.id)
);

export const TUTORIAL_STEPS: TutorialStep[] = [
  // ── Player: voting and the dealer-free fallback ─────────────────────────
  {
    id: 'welcome',
    chapter: 'Player',
    title: 'Welcome to the table',
    body: (
      <>
        <p>
          A round is simple: players vote, someone reveals the results, and
          the team discusses before starting the next one.
        </p>
      </>
    ),
    task: {
      prompt: 'Click Next to continue.',
      // Clicking Next leaves this step, so the task is completed by the
      // navigation itself rather than by an action on the practice table.
      isComplete: () => false,
    },
    focus: 'next',
    roleToggles: [],
    fixture: fixture([
      playerYou(),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya', '8'),
      player('sam', 'Sam'),
      player('morgan', 'Morgan'),
    ]),
  },
  {
    id: 'vote',
    chapter: 'Player',
    title: 'Cast your vote',
    body: (
      <>
        <p>
          Pick a card for this story. Numbers are story points;{' '}
          <strong>?</strong> means you need more information; the ban symbol
          means you abstain.
        </p>
      </>
    ),
    task: {
      prompt: 'Click a card to cast your vote.',
      feedback: 'Your vote was recorded.',
      insight: 'Others see that you voted, but not what you voted.',
      isComplete: (state) => {
        const self = getSelf(state);
        return self?.role === ROLES.PLAYER && self.hasVoted;
      },
    },
    focus: 'cards',
    roleToggles: [],
    fixture: fixture([
      playerYou(),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya', '8'),
      player('sam', 'Sam', '8'),
      player('morgan', 'Morgan', '13'),
    ]),
  },
  {
    id: 'reveal',
    chapter: 'Player',
    title: 'Reveal results',
    body: (
      <>
        <p>
          Everyone has voted. Reveal the results to see how the round moves on.
        </p>
      </>
    ),
    task: {
      prompt: 'Click Reveal Results.',
      feedback:
        'The results were revealed. You now see a summary of the votes, and what each player individually voted.',
      isComplete: (state) => state.reveal,
    },
    focus: 'reveal',
    roleToggles: [],
    fixture: fixture([
      playerYou('5'),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya', '8'),
      player('sam', 'Sam', '8'),
      player('morgan', 'Morgan', '13'),
    ]),
  },
  {
    id: 'reset',
    chapter: 'Player',
    title: 'Start the next round',
    body: (
      <>
        <p>
          Once the team has discussed the result, clear the votes and start a
          fresh round.
        </p>
      </>
    ),
    task: {
      prompt: 'Click Next Round.',
      feedback: 'Votes were cleared and a new round has started.',
      isComplete: (state) => state.round > 0 && !state.reveal,
    },
    focus: 'reset',
    roleToggles: [],
    fixture: fixture(
      [
        playerYou('5'),
        player('alex', 'Alex', '5'),
        player('priya', 'Priya', '8'),
        player('sam', 'Sam', '8'),
        player('morgan', 'Morgan', '13'),
      ],
      { reveal: true }
    ),
  },

  // ── Dealer: taking the seat, running rounds, managing AFK ──────────────
  {
    id: 'become-dealer',
    chapter: 'Dealer',
    title: 'Become the dealer',
    body: (
      <>
        <p>
          A dealer is an optional player who can run the round for other
          players.
        </p>
        <p>
          Click the &quot;Become Dealer&quot; button to take the seat.
        </p>
      </>
    ),
    mobileBody: (
      <>
        <p>
          A dealer is an optional player who can run the round for other
          players.
        </p>
        <p>
          Open the menu and click the &quot;Become Dealer&quot; button to take
          the seat.
        </p>
      </>
    ),
    task: {
      prompt: 'Click Become Dealer.',
      mobilePrompt: 'Open the menu and click Become Dealer.',
      feedback: "You're now the dealer.",
      insight: 'If you’ve already voted in this round, your vote has now been discarded.',
      isComplete: selfIsDealer,
    },
    focus: 'dealer-toggle',
    roleToggles: ['dealer'],
    fixture: fixture([
      playerYou('5'),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya', '8'),
      player('sam', 'Sam', '8'),
      dealer('morgan', 'Morgan', '5'),
    ]),
  },
  {
    id: 'run-round',
    chapter: 'Dealer',
    title: 'Run a round as dealer',
    body: (
      <>
        <p>The dealer does not partake in voting.</p>
        <p>
          In this case, all players have already voted; you may now reveal the
          results.
        </p>
      </>
    ),
    task: {
      prompt: 'Click Reveal Results.',
      feedback:
        'You revealed the results, as before. Keep in mind: When a dealer is present in a room, only they can reveal the results.',
      isComplete: (state) => state.reveal,
    },
    focus: 'reveal',
    roleToggles: [],
    fixture: fixture([
      dealerYou(),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya', '8'),
      player('sam', 'Sam', '8'),
      player('morgan', 'Morgan', '13'),
    ]),
  },
  {
    id: 'dealer-afk',
    chapter: 'Dealer',
    title: 'Dealer and AFK',
    body: (
      <>
        <p>
          The dealer may send players AFK by clicking the coffee mug symbol on
          their card slot.
        </p>
      </>
    ),
    task: {
      prompt:
        'Send a player AFK by clicking the coffee mug symbol on their card slot.',
      feedback: 'That player is AFK now.',
      insight:
        'A dealer cannot return a player to the game, only the players themselves can.',
      // Only a player you sent AFK counts — going AFK yourself (as dealer)
      // must not falsely complete the task, and participants already AFK in
      // the fixture do not count either.
      isComplete: (state) =>
        state.users.some(
          (user) =>
            user.role === ROLES.AFK &&
            user.id !== YOU_ID &&
            !dealerAfkFixtureAfkIds.has(user.id)
        ),
    },
    focus: 'dealer-actions',
    roleToggles: [],
    fixture: dealerAfkFixture,
  },

  // ── AFK: stepping out and coming back ───────────────────────────────────
  {
    id: 'afk',
    chapter: 'AFK',
    title: 'Go AFK',
    body: (
      <>
        <p>You may go AFK at any point.</p>
      </>
    ),
    task: {
      prompt: 'Click Go AFK.',
      mobilePrompt: 'Open the menu and click Go AFK.',
      feedback: "You're now AFK.",
      insight:
        "If you've voted in this round, that vote has now been removed. You are also no longer required to vote before the votes can be revealed.",
      isComplete: selfIsAFK,
    },
    focus: 'afk-toggle',
    roleToggles: ['afk'],
    fixture: fixture([
      playerYou('5'),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya', '8'),
      player('sam', 'Sam', '8'),
      dealer('morgan', 'Morgan'),
    ]),
  },
  {
    id: 'return',
    chapter: 'AFK',
    title: 'Return to the game',
    body: (
      <>
        <p>You may return to the game at any point.</p>
      </>
    ),
    task: {
      prompt: 'Click Return to Game.',
      feedback: "You've returned to the game.",
      insight:
        "If you were a dealer before you went AFK, you're not automatically returned to that role.",
      isComplete: (state) => getSelf(state)?.role === ROLES.PLAYER,
    },
    focus: 'return',
    roleToggles: ['afk'],
    fixture: fixture([
      afkYou(),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya', '8'),
      player('sam', 'Sam', '8'),
      dealer('morgan', 'Morgan'),
    ]),
  },

  // ── Recap ────────────────────────────────────────────────────────────────
  {
    id: 'recap',
    chapter: 'Recap',
    title: 'You’re ready to play',
    roleToggles: ['afk', 'dealer'],
    body: (
      <>
        <p>That&apos;s the loop: vote, reveal, next round.</p>
        <p>
          You may replay this tutorial by clicking &quot;How to play&quot; in a
          room or &quot;New here? Take the tour&quot; on the join screen.
        </p>
      </>
    ),
    fixture: fixture([
      playerYou('5'),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya', '8'),
      player('sam', 'Sam', '8'),
      player('morgan', 'Morgan', '13'),
    ]),
  },
];
