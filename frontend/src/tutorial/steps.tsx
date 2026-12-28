import type { ReactNode } from 'react';
import { ROLES } from '../constants';
import type { User } from '../hooks/useBacklogRoyale';
import { getSelf, YOU_ID } from './practiceRoom';
import type { PracticeState } from './practiceRoom';
import { RoleRecap } from './RoleRecap';

export type TutorialFocusTarget =
  | 'cards'
  | 'reveal'
  | 'dealer-toggle'
  | 'afk-toggle'
  | 'dealer-actions'
  | 'return';

export interface TutorialTask {
  prompt: string;
  feedback: string;
  /** Shown only after the task is done: the surprising follow-up to point out. */
  insight?: string;
  isComplete: (state: PracticeState) => boolean;
}

export interface TutorialStep {
  id: string;
  chapter: string;
  title: string;
  body: ReactNode;
  task?: TutorialTask;
  /** The exact control or control group the current task asks for. */
  focus?: TutorialFocusTarget;
  fixture: PracticeState;
}

const player = (id: string, name: string, vote?: string): User => ({
  id,
  name,
  role: ROLES.PLAYER,
  hasVoted: vote !== undefined,
  vote,
});

const dealer = (id: string, name: string): User => ({
  id,
  name,
  role: ROLES.DEALER,
  hasVoted: false,
});

const afk = (id: string, name: string): User => ({
  id,
  name,
  role: ROLES.AFK,
  hasVoted: false,
});

const fixture = (users: User[]): PracticeState => ({
  users,
  reveal: false,
  round: 0,
});

const playerYou = (vote?: string): User => player(YOU_ID, 'You', vote);
const dealerYou = (): User => dealer(YOU_ID, 'You');
const afkYou = (): User => afk(YOU_ID, 'You');

const selfIsDealer = (state: PracticeState) =>
  getSelf(state)?.role === ROLES.DEALER;

const selfIsAFK = (state: PracticeState) => getSelf(state)?.role === ROLES.AFK;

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
        <p>Try anything — nothing here changes a real room.</p>
      </>
    ),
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
      feedback:
        'Vote recorded. The room sees a card back and one more player in the progress count.',
      insight:
        'Nobody can see which card you picked yet, and you can change it until the results are revealed.',
      isComplete: (state) => {
        const self = getSelf(state);
        return self?.role === ROLES.PLAYER && self.hasVoted;
      },
    },
    focus: 'cards',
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
    title: 'Reveal and reset',
    body: (
      <>
        <p>
          Everyone has voted. Reveal the results and see how the round moves
          on.
        </p>
      </>
    ),
    task: {
      prompt: 'Click Reveal Results.',
      feedback: 'Revealed. The summary replaces the card grid for everyone.',
      insight:
        'Next Round clears every vote and starts a fresh round. Any non-AFK player can use these controls.',
      isComplete: (state) => state.reveal,
    },
    focus: 'reveal',
    fixture: fixture([
      playerYou('5'),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya', '8'),
      player('sam', 'Sam', '8'),
      player('morgan', 'Morgan', '13'),
    ]),
  },

  // ── Dealer: taking the seat, running rounds, managing AFK ──────────────
  {
    id: 'become-dealer',
    chapter: 'Dealer',
    title: 'Become the dealer',
    body: (
      <>
        <p>
          A <strong>dealer</strong> is an optional player who runs the round
          instead of voting. Morgan is in that seat now.
        </p>
        <p>
          Take the seat from the header and watch what happens to your vote,
          Morgan, and the round controls.
        </p>
      </>
    ),
    task: {
      prompt: 'Click Become Dealer in the header.',
      feedback:
        'You’re the dealer now. Your vote was cleared and Morgan is a player again.',
      insight:
        'Taking the seat always demotes the current dealer, and your old vote does not come back if you step down. The round now waits for Morgan’s vote.',
      isComplete: selfIsDealer,
    },
    focus: 'dealer-toggle',
    fixture: fixture([
      playerYou('5'),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya', '8'),
      player('sam', 'Sam', '8'),
      dealer('morgan', 'Morgan'),
    ]),
  },
  {
    id: 'run-round',
    chapter: 'Dealer',
    title: 'Run a round as dealer',
    body: (
      <>
        <p>
          As dealer you don’t vote, so the card grid is replaced. Everyone
          else has voted; the round is ready to reveal.
        </p>
        <p>Try revealing it, then start the next round.</p>
      </>
    ),
    task: {
      prompt: 'Click Reveal Results.',
      feedback:
        'Revealed. Everyone can now see the distribution and each player’s card.',
      insight:
        'The progress count only includes players — the dealer and anyone AFK never have to vote. Next Round clears the votes and starts over.',
      isComplete: (state) => state.reveal,
    },
    focus: 'reveal',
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
          As dealer you can take a player out of the round. Use the coffee
          control on any player’s row.
        </p>
      </>
    ),
    task: {
      prompt: 'Send a player AFK using the coffee control on their row.',
      feedback: 'That player is AFK now.',
      insight:
        'They left the progress count, but you can’t bring them back — only they can. Going AFK yourself vacates the dealer seat.',
      // Only a player you sent AFK counts — going AFK yourself (as dealer)
      // must not falsely complete the task.
      isComplete: (state) =>
        state.users.some(
          (user) =>
            user.role === ROLES.AFK && user.id !== YOU_ID && user.id !== 'morgan'
        ),
    },
    focus: 'dealer-actions',
    fixture: fixture([
      dealerYou(),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya', '8'),
      player('sam', 'Sam', '8'),
      afk('morgan', 'Morgan'),
    ]),
  },

  // ── AFK: stepping out and coming back ───────────────────────────────────
  {
    id: 'afk',
    chapter: 'AFK',
    title: 'Go AFK',
    body: (
      <>
        <p>
          Step out for a moment with Go AFK in the header. Watch what happens
          to your vote and the voting panel.
        </p>
      </>
    ),
    task: {
      prompt: 'Click Go AFK in the header.',
      feedback: 'You’re AFK. Your vote was cleared and you’re out of the round.',
      insight:
        'You are no longer counted in progress, and only you can return — the dealer cannot bring you back.',
      isComplete: selfIsAFK,
    },
    focus: 'afk-toggle',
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
        <p>You’re AFK. Bring yourself back in.</p>
      </>
    ),
    task: {
      prompt: 'Click Return to Game.',
      feedback: 'You’re back as a player.',
      insight:
        'Only you could do that, and your old vote did not return with you. Morgan is still the dealer, so the round controls stay with them.',
      isComplete: (state) => getSelf(state)?.role === ROLES.PLAYER,
    },
    focus: 'return',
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
    body: (
      <>
        <p>
          That’s the loop: vote, reveal, reset. In a real room you start as a
          player; take the dealer seat only when you want to run the round.
        </p>
        <p>
          Reopen this tour any time with <strong>How to play</strong>.
        </p>
        <RoleRecap />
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
