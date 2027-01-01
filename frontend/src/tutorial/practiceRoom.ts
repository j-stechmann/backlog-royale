import { CARD_VALUES, ROLES } from '../constants';
import type { User } from '../hooks/useBacklogRoyale';

// The tutorial's practice table has exactly one real viewer, "You". Every
// other row is a fictional participant used to set up a lesson.
export const YOU_ID = 'you';

export interface PracticeState {
  users: User[];
  reveal: boolean;
  round: number;
}

export type PracticeAction =
  | { type: 'VOTE'; vote: string }
  | { type: 'REVEAL' }
  | { type: 'RESET' }
  | { type: 'TOGGLE_ROLE' }
  | { type: 'TOGGLE_AFK'; userId?: string };

export const getSelf = (state: PracticeState): User | undefined =>
  state.users.find((user) => user.id === YOU_ID);

// Fictional players cannot return from AFK themselves, so a reset brings
// back anyone the learner sent AFK unless they are AFK in the step fixture
// (for example Morgan in the Dealer and AFK lesson). Returning from AFK always
// makes the participant a player on the live server, so this keeps the
// one-dealer invariant and preserves deliberate dealer/player role changes.
export const restoreFixtureAfkPlayers = (
  state: PracticeState,
  fixture: PracticeState
): PracticeState => {
  const seedById = new Map(fixture.users.map((user) => [user.id, user]));
  let changed = false;
  const users = state.users.map((user) => {
    if (user.role !== ROLES.AFK) return user;
    const seed = seedById.get(user.id);
    if (!seed || seed.role === ROLES.AFK) return user;
    changed = true;
    return { ...clearVote(user), role: ROLES.PLAYER };
  });
  return changed ? { ...state, users } : state;
};

// Fictional players cannot act on their own, so a practice-table reset would
// leave reveal tasks waiting for votes they can never cast. Re-seed the
// fixture's votes after a reset so the scenario stays completable, while
// keeping any role changes the learner made intact. A fixture dealer may also
// carry the vote they would cast once demoted to a player (e.g. when the
// learner takes the dealer seat), so reseeding seeds that vote too.
export const reseedFixtureVotes = (
  state: PracticeState,
  fixture: PracticeState
): PracticeState => {
  const seedById = new Map(fixture.users.map((user) => [user.id, user]));
  return {
    ...state,
    users: state.users.map((user) => {
      if (user.role !== ROLES.PLAYER) return user;
      const seed = seedById.get(user.id);
      if (!seed) return user;
      if (seed.role === ROLES.PLAYER && !seed.hasVoted) return user;
      if (seed.vote === undefined) return user;
      return { ...user, hasVoted: true, vote: seed.vote };
    }),
  };
};

export const hasDealer = (state: PracticeState): boolean =>
  state.users.some((user) => user.role === ROLES.DEALER);

export const canManageRound = (state: PracticeState): boolean => {
  const self = getSelf(state);
  if (!self || self.role === ROLES.AFK) return false;
  return self.role === ROLES.DEALER || !hasDealer(state);
};

export const canReveal = (state: PracticeState): boolean => {
  if (!canManageRound(state)) return false;
  const players = state.users.filter((user) => user.role === ROLES.PLAYER);
  return players.length > 0 && players.every((user) => user.hasVoted);
};

const clearVote = (user: User): User => ({
  ...user,
  hasVoted: false,
  vote: undefined,
});

// A deliberately small model of the rules needed for the guided scenarios.
// The live game remains server-authoritative; this reducer never leaves the
// browser and never sends actions over the WebSocket.
export const practiceReducer = (
  state: PracticeState,
  action: PracticeAction
): PracticeState => {
  switch (action.type) {
    case 'VOTE': {
      const self = getSelf(state);
      if (
        !self ||
        self.role !== ROLES.PLAYER ||
        state.reveal ||
        !CARD_VALUES.includes(action.vote)
      ) {
        return state;
      }
      return {
        ...state,
        users: state.users.map((user) =>
          user.id === YOU_ID
            ? { ...user, hasVoted: true, vote: action.vote }
            : user
        ),
      };
    }

    case 'REVEAL': {
      if (state.reveal || !canReveal(state)) return state;
      return { ...state, reveal: true };
    }

    case 'RESET': {
      if (!canManageRound(state)) return state;
      return {
        ...state,
        reveal: false,
        round: state.round + 1,
        users: state.users.map(clearVote),
      };
    }

    case 'TOGGLE_ROLE': {
      const self = getSelf(state);
      if (!self) return state;
      if (self.role === ROLES.DEALER) {
        return {
          ...state,
          users: state.users.map((user) =>
            user.id === YOU_ID ? { ...user, role: ROLES.PLAYER } : user
          ),
        };
      }
      return {
        ...state,
        users: state.users.map((user) => {
          if (user.id === YOU_ID) {
            return { ...clearVote(user), role: ROLES.DEALER };
          }
          if (user.role === ROLES.DEALER) {
            // A fixture dealer can carry a latent vote for reseeding after a
            // reset; clear it on direct demotion so the summary cannot count a
            // vote that the row still shows as uncast.
            return { ...clearVote(user), role: ROLES.PLAYER };
          }
          return user;
        }),
      };
    }

    case 'TOGGLE_AFK': {
      const self = getSelf(state);
      if (!self) return state;
      const targetId =
        action.userId && self.role === ROLES.DEALER ? action.userId : YOU_ID;
      const target = state.users.find((user) => user.id === targetId);
      if (!target) return state;

      if (target.role === ROLES.AFK) {
        // Only the AFK participant can bring themselves back.
        if (targetId !== YOU_ID) return state;
        return {
          ...state,
          users: state.users.map((user) =>
            user.id === YOU_ID ? { ...user, role: ROLES.PLAYER } : user
          ),
        };
      }

      return {
        ...state,
        users: state.users.map((user) =>
          user.id === targetId
            ? { ...clearVote(user), role: ROLES.AFK }
            : user
        ),
      };
    }
  }
};
