import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ROLES } from '../constants';
import { practiceReducer } from './practiceRoom';
import { TUTORIAL_STEPS } from './steps';
import type { TutorialStep } from './steps';

const stepCopy = (step: TutorialStep) =>
  [
    step.title,
    renderToStaticMarkup(<>{step.body}</>).replace(/<[^>]+>/g, ' '),
    step.task?.prompt ?? '',
    step.task?.feedback ?? '',
    step.task?.insight ?? '',
  ]
    .join(' ')
    .replace(/\s+/g, ' ');

describe('TUTORIAL_STEPS', () => {
  it('asks the learner to click Next on the welcome step', () => {
    const welcome = TUTORIAL_STEPS[0];
    expect(welcome.id).toBe('welcome');
    expect(welcome.task?.prompt).toBe('Click Next to continue.');
    expect(welcome.focus).toBe('next');
  });

  it('keeps each role in one contiguous block', () => {
    expect(TUTORIAL_STEPS.map((step) => step.chapter)).toEqual([
      'Player',
      'Player',
      'Player',
      'Player',
      'Dealer',
      'Dealer',
      'Dealer',
      'AFK',
      'AFK',
      'Recap',
    ]);
  });

  it('keeps dealer mechanics out of the Player block and introduces them in the Dealer block', () => {
    const playerSteps = TUTORIAL_STEPS.filter((step) => step.chapter === 'Player');
    for (const step of playerSteps) {
      expect(
        step.fixture.users.some((user) => user.role === ROLES.DEALER)
      ).toBe(false);
      expect(stepCopy(step).toLowerCase()).not.toContain('dealer');
    }

    const firstDealerStep = TUTORIAL_STEPS.find(
      (step) => step.chapter === 'Dealer'
    );
    expect(firstDealerStep?.id).toBe('become-dealer');
    expect(
      firstDealerStep?.fixture.users.some((user) => user.role === ROLES.DEALER)
    ).toBe(true);
    expect(stepCopy(firstDealerStep!).toLowerCase()).toContain(
      'dealer is an optional player'
    );
    expect(stepCopy(firstDealerStep!)).not.toContain('Morgan');
  });

  it('teaches revealing and resetting before dealer powers, and leaving AFK before returning', () => {
    const ids = TUTORIAL_STEPS.map((step) => step.id);
    expect(ids.indexOf('reveal')).toBeLessThan(ids.indexOf('reset'));
    expect(ids.indexOf('reset')).toBeLessThan(ids.indexOf('become-dealer'));
    expect(ids.indexOf('become-dealer')).toBeLessThan(ids.indexOf('run-round'));
    expect(ids.indexOf('run-round')).toBeLessThan(ids.indexOf('dealer-afk'));
    expect(ids.indexOf('dealer-afk')).toBeLessThan(ids.indexOf('afk'));
    expect(ids.indexOf('afk')).toBeLessThan(ids.indexOf('return'));
  });

  it('completes the reset lesson after starting a new round', () => {
    const step = TUTORIAL_STEPS.find((candidate) => candidate.id === 'reset')!;
    expect(step.fixture.reveal).toBe(true);
    expect(step.task?.isComplete(step.fixture)).toBe(false);
    const reset = practiceReducer(step.fixture, { type: 'RESET' });
    expect(reset.reveal).toBe(false);
    expect(reset.round).toBe(1);
    expect(reset.users.every((user) => !user.hasVoted && !user.vote)).toBe(true);
    expect(step.task?.isComplete(reset)).toBe(true);
  });

  it('does not count the dealer-afk fixture AFK participant as task completion', () => {
    const step = TUTORIAL_STEPS.find((candidate) => candidate.id === 'dealer-afk');
    expect(step?.fixture.users.some((user) => user.role === ROLES.AFK)).toBe(true);
    expect(step?.task?.isComplete(step.fixture)).toBe(false);
  });

  it('does not count a dealer going AFK themselves as sending a player AFK', () => {
    const step = TUTORIAL_STEPS.find((candidate) => candidate.id === 'dealer-afk')!;
    const dealerAfk = practiceReducer(step.fixture, { type: 'TOGGLE_AFK' });
    expect(step.task?.isComplete(dealerAfk)).toBe(false);

    const sentPlayer = practiceReducer(step.fixture, {
      type: 'TOGGLE_AFK',
      userId: 'alex',
    });
    expect(step.task?.isComplete(sentPlayer)).toBe(true);
  });

  it('only enables the role toggles each lesson needs so off-script changes cannot hide its target', () => {
    expect(
      Object.fromEntries(TUTORIAL_STEPS.map((step) => [step.id, step.roleToggles]))
    ).toEqual({
      welcome: [],
      vote: [],
      reveal: [],
      reset: [],
      'become-dealer': ['dealer'],
      'run-round': [],
      'dealer-afk': [],
      afk: ['afk'],
      return: ['afk'],
      recap: ['afk', 'dealer'],
    });
  });
});
