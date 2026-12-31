import { describe, it, expect } from 'vitest';
import { ROLES } from '../constants';
import type { User } from '../hooks/useBacklogRoyale';
import {
  canManageRound,
  canReveal,
  getSelf,
  hasDealer,
  practiceReducer,
  reseedFixtureVotes,
  restoreFixtureAfkPlayers,
  YOU_ID,
} from './practiceRoom';
import type { PracticeState } from './practiceRoom';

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

const state = (users: User[], reveal = false, round = 0): PracticeState => ({
  users,
  reveal,
  round,
});

const withDealer = () =>
  state([
    player(YOU_ID, 'You', '5'),
    player('alex', 'Alex', '5'),
    dealer('morgan', 'Morgan'),
  ]);

const withoutDealer = () =>
  state([
    player(YOU_ID, 'You', '5'),
    player('alex', 'Alex', '5'),
    player('morgan', 'Morgan', '8'),
  ]);

describe('practiceReducer', () => {
  it('records and changes your vote while voting is open', () => {
    const start = state([
      player(YOU_ID, 'You'),
      player('alex', 'Alex', '5'),
      dealer('morgan', 'Morgan'),
    ]);
    const voted = practiceReducer(start, { type: 'VOTE', vote: '8' });
    expect(getSelf(voted)).toMatchObject({ hasVoted: true, vote: '8' });

    const changed = practiceReducer(voted, { type: 'VOTE', vote: '?' });
    expect(getSelf(changed)).toMatchObject({ hasVoted: true, vote: '?' });
  });

  it('ignores invalid cards, votes after reveal, and votes from dealer or AFK', () => {
    const open = state([player(YOU_ID, 'You'), dealer('morgan', 'Morgan')]);
    expect(practiceReducer(open, { type: 'VOTE', vote: '100' })).toBe(open);
    expect(practiceReducer(open, { type: 'VOTE', vote: 'A' })).not.toBe(open);

    const revealed = state([player(YOU_ID, 'You')], true);
    expect(practiceReducer(revealed, { type: 'VOTE', vote: '5' })).toBe(
      revealed
    );

    const asDealer = state([dealer(YOU_ID, 'You'), player('alex', 'Alex')]);
    expect(practiceReducer(asDealer, { type: 'VOTE', vote: '5' })).toBe(
      asDealer
    );

    const asAfk = state([afk(YOU_ID, 'You'), player('alex', 'Alex')]);
    expect(practiceReducer(asAfk, { type: 'VOTE', vote: '5' })).toBe(asAfk);
  });

  it('allows the dealer to reveal only once every player has voted', () => {
    const waiting = state([
      dealer(YOU_ID, 'You'),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya'),
    ]);
    expect(canReveal(waiting)).toBe(false);
    expect(practiceReducer(waiting, { type: 'REVEAL' })).toBe(waiting);

    const ready = state([
      dealer(YOU_ID, 'You'),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya', '8'),
    ]);
    expect(canReveal(ready)).toBe(true);
    expect(practiceReducer(ready, { type: 'REVEAL' }).reveal).toBe(true);
  });

  it('lets any non-AFK player reveal without a dealer, but not when a dealer exists', () => {
    expect(practiceReducer(withoutDealer(), { type: 'REVEAL' }).reveal).toBe(
      true
    );
    const withDealerState = withDealer();
    expect(
      practiceReducer(withDealerState, { type: 'REVEAL' }).reveal
    ).toBe(false);

    const afkNoDealer = state([
      afk(YOU_ID, 'You'),
      player('alex', 'Alex', '5'),
    ]);
    expect(practiceReducer(afkNoDealer, { type: 'REVEAL' }).reveal).toBe(false);
  });

  it('resets votes and increments the round for whoever manages the round', () => {
    const dealerState = state(
      [dealer(YOU_ID, 'You'), player('alex', 'Alex', '5')],
      true,
      2
    );
    const reset = practiceReducer(dealerState, { type: 'RESET' });
    expect(reset.reveal).toBe(false);
    expect(reset.round).toBe(3);
    expect(reset.users.every((user) => !user.hasVoted && !user.vote)).toBe(true);

    const noDealer = withoutDealer();
    expect(practiceReducer(noDealer, { type: 'RESET' }).round).toBe(1);

    const withDealerState = withDealer();
    expect(practiceReducer(withDealerState, { type: 'RESET' })).toBe(
      withDealerState
    );
  });

  it('re-seeds fixture player votes after a reset while keeping role changes', () => {
    const fixture = state([
      player(YOU_ID, 'You', '5'),
      player('alex', 'Alex', '8'),
      player('morgan', 'Morgan'),
    ]);
    const reset = state(
      [
        player(YOU_ID, 'You'),
        player('alex', 'Alex'),
        dealer('morgan', 'Morgan'),
      ],
      false,
      1
    );
    const reseeded = reseedFixtureVotes(reset, fixture);
    expect(getSelf(reseeded)).toMatchObject({ hasVoted: true, vote: '5' });
    expect(reseeded.users.find((user) => user.id === 'alex')).toMatchObject({
      hasVoted: true,
      vote: '8',
    });
    // A fictional dealer is not turned into a voter.
    expect(reseeded.users.find((user) => user.id === 'morgan')).toMatchObject({
      role: ROLES.DEALER,
      hasVoted: false,
    });
  });

  it('returns players sent AFK to the game on reset unless they are AFK in the fixture', () => {
    const fixture = state([
      dealer(YOU_ID, 'You'),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya', '8'),
      afk('morgan', 'Morgan'),
    ]);
    const sentAfk = state([
      dealer(YOU_ID, 'You'),
      afk('alex', 'Alex'),
      afk('priya', 'Priya'),
      afk('morgan', 'Morgan'),
    ]);
    const restored = restoreFixtureAfkPlayers(sentAfk, fixture);
    expect(restored.users.find((user) => user.id === 'alex')).toMatchObject({
      role: ROLES.PLAYER,
      hasVoted: false,
      vote: undefined,
    });
    expect(restored.users.find((user) => user.id === 'priya')?.role).toBe(
      ROLES.PLAYER
    );
    // A fixture AFK participant (Morgan in the Dealer and AFK lesson) stays AFK.
    expect(restored.users.find((user) => user.id === 'morgan')?.role).toBe(
      ROLES.AFK
    );
    // Deliberate non-AFK role changes are preserved.
    expect(getSelf(restored)?.role).toBe(ROLES.DEALER);

    const reseeded = reseedFixtureVotes(restored, fixture);
    expect(reseeded.users.find((user) => user.id === 'alex')).toMatchObject({
      role: ROLES.PLAYER,
      hasVoted: true,
      vote: '5',
    });
  });

  it('seeds a demoted fictional dealer with their fixture vote on reset', () => {
    const fixture = state([
      player(YOU_ID, 'You', '5'),
      player('alex', 'Alex', '5'),
      dealer('morgan', 'Morgan'),
    ]);
    // Give the fixture dealer a latent vote (as the Become the dealer lesson
    // fixture does) and verify a current PLAYER seed receives it while a
    // current DEALER does not.
    fixture.users = fixture.users.map((user) =>
      user.id === 'morgan' ? { ...user, vote: '5' } : user
    );
    const reset = state([
      dealer(YOU_ID, 'You'),
      player('alex', 'Alex'),
      player('morgan', 'Morgan'),
    ]);
    const reseeded = reseedFixtureVotes(reset, fixture);
    expect(reseeded.users.find((user) => user.id === 'morgan')).toMatchObject({
      role: ROLES.PLAYER,
      hasVoted: true,
      vote: '5',
    });
    const resetWithDealerIntact = state([
      player(YOU_ID, 'You'),
      player('alex', 'Alex'),
      dealer('morgan', 'Morgan'),
    ]);
    const reseededIntact = reseedFixtureVotes(resetWithDealerIntact, fixture);
    expect(reseededIntact.users.find((user) => user.id === 'morgan')).toMatchObject({
      role: ROLES.DEALER,
      hasVoted: false,
    });
  });

  it('demotes the old dealer, clears your vote, and has only one dealer on takeover', () => {
    const start = withDealer();
    expect(hasDealer(start)).toBe(true);

    const takenOver = practiceReducer(start, { type: 'TOGGLE_ROLE' });
    expect(getSelf(takenOver)).toMatchObject({
      role: ROLES.DEALER,
      hasVoted: false,
      vote: undefined,
    });
    expect(
      takenOver.users.filter((user) => user.role === ROLES.DEALER)
    ).toHaveLength(1);
    expect(takenOver.users.find((user) => user.id === 'morgan')?.role).toBe(
      ROLES.PLAYER
    );

    const steppedDown = practiceReducer(takenOver, { type: 'TOGGLE_ROLE' });
    expect(getSelf(steppedDown)?.role).toBe(ROLES.PLAYER);
    expect(getSelf(steppedDown)?.hasVoted).toBe(false);
    expect(hasDealer(steppedDown)).toBe(false);
    expect(canManageRound(steppedDown)).toBe(true);
  });

  it('clears a latent fixture dealer vote when demoting the dealer directly', () => {
    const start = state([
      player(YOU_ID, 'You', '5'),
      player('alex', 'Alex', '5'),
      { ...dealer('morgan', 'Morgan'), vote: '5' },
    ], true);

    const takenOver = practiceReducer(start, { type: 'TOGGLE_ROLE' });
    expect(takenOver.users.find((user) => user.id === 'morgan')).toMatchObject({
      role: ROLES.PLAYER,
      hasVoted: false,
      vote: undefined,
    });
    // The latent fixture vote is still available to the reset reseed.
    const reseeded = reseedFixtureVotes(takenOver, start);
    expect(reseeded.users.find((user) => user.id === 'morgan')).toMatchObject({
      role: ROLES.PLAYER,
      hasVoted: true,
      vote: '5',
    });
  });

  it('clears a vote on going AFK and excludes AFK from voting and round management', () => {
    const wentAfk = practiceReducer(withDealer(), { type: 'TOGGLE_AFK' });
    expect(getSelf(wentAfk)).toMatchObject({
      role: ROLES.AFK,
      hasVoted: false,
      vote: undefined,
    });
    expect(canManageRound(wentAfk)).toBe(false);
    expect(practiceReducer(wentAfk, { type: 'VOTE', vote: '5' })).toBe(wentAfk);

    const returned = practiceReducer(wentAfk, { type: 'TOGGLE_AFK' });
    expect(getSelf(returned)?.role).toBe(ROLES.PLAYER);
  });

  it('lets a dealer send a player AFK, but never bring them back or target outside players', () => {
    const start = state([
      dealer(YOU_ID, 'You'),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya', '8'),
    ]);
    const sent = practiceReducer(start, {
      type: 'TOGGLE_AFK',
      userId: 'alex',
    });
    expect(sent.users.find((user) => user.id === 'alex')?.role).toBe(ROLES.AFK);
    expect(sent.users.find((user) => user.id === 'alex')?.vote).toBeUndefined();

    const tryReturn = practiceReducer(sent, {
      type: 'TOGGLE_AFK',
      userId: 'alex',
    });
    expect(tryReturn).toBe(sent);

    expect(
      practiceReducer(start, { type: 'TOGGLE_AFK', userId: 'nobody' })
    ).toBe(start);
  });

  it('falls back to toggling yourself when a non-dealer targets someone else', () => {
    const start = withDealer();
    const result = practiceReducer(start, {
      type: 'TOGGLE_AFK',
      userId: 'alex',
    });
    expect(getSelf(result)?.role).toBe(ROLES.AFK);
    expect(result.users.find((user) => user.id === 'alex')?.role).toBe(
      ROLES.PLAYER
    );
  });

  it('vacates the dealer seat when the dealer goes AFK, returning to dealer-free mode', () => {
    const start = state([
      dealer(YOU_ID, 'You'),
      player('alex', 'Alex', '5'),
      player('priya', 'Priya', '8'),
    ]);
    const wentAfk = practiceReducer(start, { type: 'TOGGLE_AFK' });
    expect(getSelf(wentAfk)?.role).toBe(ROLES.AFK);
    expect(hasDealer(wentAfk)).toBe(false);

    const returned = practiceReducer(wentAfk, { type: 'TOGGLE_AFK' });
    expect(getSelf(returned)?.role).toBe(ROLES.PLAYER);
    expect(hasDealer(returned)).toBe(false);
    expect(canManageRound(returned)).toBe(true);
  });
});
