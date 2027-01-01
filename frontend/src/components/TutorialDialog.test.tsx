import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { TutorialDialog } from './TutorialDialog';

const renderTutorial = (returnToRoom = false) => {
  const onClose = vi.fn();
  render(<TutorialDialog onClose={onClose} returnToRoom={returnToRoom} />);
  return { onClose };
};

const practiceTable = () => within(screen.getByRole('region', { name: 'Practice table' }));
const tourGuide = () => within(screen.getByRole('complementary', { name: 'Tour guide' }));

const goToStep = (targetIndex: number) => {
  for (let index = 0; index < targetIndex; index += 1) {
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  }
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('TutorialDialog', () => {
  it('opens on the welcome step in an accessible dialog and focuses the step heading', async () => {
    renderTutorial();

    const dialog = screen.getByRole('dialog', { name: 'How to play' });
    expect(within(dialog).getByRole('heading', { name: 'Welcome to the table' })).toBeDefined();
    expect(within(dialog).getByText('Step 1 of 10')).toBeDefined();
    expect(within(dialog).getByRole('button', { name: 'Back' })).toHaveProperty('disabled', true);
    // The dialog description is announced with the Player block, so it must
    // not introduce dealer or AFK concepts before the Dealer block.
    const descriptionId = dialog.getAttribute('aria-describedby');
    expect(descriptionId).toBeTruthy();
    expect(document.getElementById(descriptionId!)?.textContent).not.toMatch(/dealer|afk/i);

    // The welcome step's task introduces the tutorial's own Next control.
    expect(within(dialog).getByText('Your turn')).toBeDefined();
    expect(within(dialog).getByText('Click Next to continue.')).toBeDefined();
    expect(
      within(dialog).getByRole('button', { name: 'Next' }).className
    ).toContain('tutorial-attention');

    // Brand and room indicator mirror the real header; there is no separate
    // "practice table" badge or tutorial-only role panel.
    expect(within(dialog).getByText('Backlog Royale')).toBeDefined();
    expect(within(dialog).getByTestId('tutorial-room-id').textContent).toBe('practice');
    expect(within(dialog).getByTestId('tutorial-desktop-controls')).toBeDefined();
    expect(within(dialog).queryByTestId('desktop-controls')).toBeNull();
    expect(within(dialog).queryByText('Practice table')).toBeNull();

    // The real role controls belong to the header bar, not a separate
    // tutorial-only panel above the practice table.
    const goAfk = within(dialog).getByRole('button', { name: 'Go AFK' });
    const skip = within(dialog).getByRole('button', { name: 'Skip tour' });
    const becomeDealer = within(dialog).getByRole('button', { name: 'Become Dealer' });
    expect(becomeDealer).toBeDefined();
    // Player-block lessons disable the unrelated role toggles.
    expect(goAfk).toHaveProperty('disabled', true);
    expect(becomeDealer).toHaveProperty('disabled', true);
    expect(practiceTable().queryByRole('button', { name: 'Become Dealer' })).toBeNull();

    // Skip tour uses the same header-control button styling as the toggles.
    for (const className of ['h-9', 'rounded-xl', 'border-line', 'bg-surface', 'text-sm', 'font-bold']) {
      expect(skip.className).toContain(className);
      expect(goAfk.className).toContain(className);
    }

    // The guide stays pinned below the header, and the practice table is not
    // an extra nested scroll region.
    const guide = screen.getByRole('complementary', { name: 'Tour guide' });
    const table = screen.getByRole('region', { name: 'Practice table' });
    expect(table.contains(guide)).toBe(false);
    expect(table.className).not.toContain('overflow-y-auto');
    expect(table.getAttribute('tabindex')).toBeNull();

    await waitFor(() =>
      expect(document.activeElement).toBe(
        within(dialog).getByRole('heading', { name: 'Welcome to the table' })
      )
    );
  });

  it('records a vote through the real voting panel and reacts to the completed task', () => {
    renderTutorial();
    goToStep(1);

    expect(tourGuide().getByRole('heading', { name: 'Cast your vote' })).toBeDefined();
    expect(screen.getByText('Click a card to cast your vote.')).toBeDefined();
    expect(practiceTable().getAllByRole('img', { name: 'Voted' })).toHaveLength(4);

    // Only the eligible cards pulse — not the whole voting panel.
    const card5 = practiceTable().getByRole('button', { name: '5' });
    expect(card5.className).toContain('tutorial-attention');
    expect(
      practiceTable().getByRole('heading', { name: 'Cast your vote' }).closest('.tutorial-attention')
    ).toBeNull();
    // The follow-up insight is only revealed after the player has tried it.
    expect(screen.queryByText('Worth knowing:')).toBeNull();

    fireEvent.click(card5);

    expect(practiceTable().getAllByRole('img', { name: 'Voted' })).toHaveLength(5);
    expect(practiceTable().getByRole('button', { name: '5' }).className).not.toContain(
      'tutorial-attention'
    );
    expect(screen.getByText('Task complete')).toBeDefined();
    expect(screen.getByText('Your vote was recorded.')).toBeDefined();
    expect(screen.getByText('Worth knowing:')).toBeDefined();
    expect(screen.getByText('Others see that you voted, but not what you voted.')).toBeDefined();
  });

  it('lets a player reveal results in the Player block, before any dealer lesson', () => {
    renderTutorial();
    goToStep(2);

    expect(tourGuide().getByRole('heading', { name: 'Reveal results' })).toBeDefined();
    const reveal = practiceTable().getByRole('button', { name: 'Reveal Results (5/5)' });
    expect(reveal.className).toContain('tutorial-attention');
    // The cue is on the Reveal button itself, not the whole player list.
    expect(
      screen.getByRole('region', { name: 'Players' }).className
    ).not.toContain('tutorial-attention');

    // This step has no "Worth knowing" follow-up.
    expect(screen.queryByText('Worth knowing:')).toBeNull();

    fireEvent.click(reveal);
    expect(practiceTable().getByRole('heading', { name: 'Voting Summary' })).toBeDefined();
    expect(
      practiceTable().getByRole('button', { name: 'Reveal Results (5/5)' }).className
    ).toContain('outline-ok');
    expect(screen.getByText('Task complete')).toBeDefined();
    expect(
      screen.getByText(
        'The results were revealed. You now see a summary of the votes, and what each player individually voted.'
      )
    ).toBeDefined();
    expect(screen.queryByText('Worth knowing:')).toBeNull();
  });

  it('clears the votes and starts a new round from the Next Round control', () => {
    renderTutorial();
    goToStep(3);

    expect(tourGuide().getByRole('heading', { name: 'Start the next round' })).toBeDefined();
    expect(practiceTable().getByRole('heading', { name: 'Voting Summary' })).toBeDefined();
    expect(screen.getByText('Click Next Round.')).toBeDefined();
    const nextRound = practiceTable().getByRole('button', { name: 'Next Round' });
    expect(nextRound.className).toContain('tutorial-attention');
    expect(screen.queryByText('Task complete')).toBeNull();

    fireEvent.click(nextRound);

    expect(screen.getByText('Task complete')).toBeDefined();
    expect(screen.getByText('Votes were cleared and a new round has started.')).toBeDefined();
    expect(practiceTable().getByRole('heading', { name: 'Cast your vote' })).toBeDefined();
    expect(practiceTable().queryAllByRole('img', { name: 'Voted' })).toHaveLength(0);
    expect(
      practiceTable().getByRole('button', { name: 'Reveal Results (0/5)' })
    ).toHaveProperty('disabled', true);
    expect(
      practiceTable().getByRole('button', { name: 'Next Round' }).className
    ).toContain('outline-ok');
  });

  it('re-seeds fixture votes so Next Round cannot dead-end the reveal lessons', () => {
    renderTutorial();
    goToStep(2);

    // Resetting before revealing restores the fixture votes, so the pulsing
    // Reveal Results target stays enabled and the lesson remains completable.
    fireEvent.click(practiceTable().getByRole('button', { name: 'Next Round' }));
    const reveal = practiceTable().getByRole('button', { name: 'Reveal Results (5/5)' });
    expect(reveal).toHaveProperty('disabled', false);
    expect(reveal.className).toContain('tutorial-attention');
    fireEvent.click(reveal);
    expect(screen.getByText('Task complete')).toBeDefined();

    // As dealer, Next Round leaves all fictional players voted, so Reveal
    // Results is immediately available again.
    cleanup();
    renderTutorial();
    goToStep(5);
    fireEvent.click(practiceTable().getByRole('button', { name: 'Next Round' }));
    const dealerReveal = practiceTable().getByRole('button', {
      name: 'Reveal Results (4/4)',
    });
    expect(dealerReveal).toHaveProperty('disabled', false);
    fireEvent.click(dealerReveal);
    expect(screen.getByText('Task complete')).toBeDefined();
  });

  it('returns fictional players sent AFK when Next Round starts a new round, so a dealer reveal cannot dead-end', () => {
    renderTutorial();
    goToStep(5);

    for (const name of ['Alex', 'Priya', 'Sam', 'Morgan']) {
      fireEvent.click(practiceTable().getByRole('button', { name: `Send ${name} AFK` }));
    }
    expect(
      practiceTable().getByRole('button', { name: 'Reveal Results (0/0)' })
    ).toHaveProperty('disabled', true);
    expect(screen.getByText('Click Reveal Results.')).toBeDefined();

    fireEvent.click(practiceTable().getByRole('button', { name: 'Next Round' }));

    const reveal = practiceTable().getByRole('button', {
      name: 'Reveal Results (4/4)',
    });
    expect(reveal).toHaveProperty('disabled', false);
    expect(reveal.className).toContain('tutorial-attention');
    expect(screen.getByText('Click Reveal Results.')).toBeDefined();
    expect(screen.queryByText('Task complete')).toBeNull();
  });

  it('re-seeds a demoted fictional dealer after Next Round so Become the dealer cannot dead-end', () => {
    renderTutorial();
    goToStep(4);

    // Taking the seat demotes Morgan to a player who has not voted yet.
    fireEvent.click(screen.getByRole('button', { name: 'Become Dealer' }));
    expect(
      practiceTable().getByRole('button', { name: 'Reveal Results (3/4)' })
    ).toHaveProperty('disabled', true);

    // Next Round seeds Morgan's latent fixture vote now that they are a player,
    // keeping the practice round revealable instead of waiting forever.
    fireEvent.click(practiceTable().getByRole('button', { name: 'Next Round' }));
    const reveal = practiceTable().getByRole('button', { name: 'Reveal Results (4/4)' });
    expect(reveal).toHaveProperty('disabled', false);
    fireEvent.click(reveal);
    expect(practiceTable().getByRole('heading', { name: 'Voting Summary' })).toBeDefined();

    // Stepping down and starting a new round also leaves every player voted.
    cleanup();
    renderTutorial();
    goToStep(4);
    fireEvent.click(screen.getByRole('button', { name: 'Become Dealer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dealer' }));
    expect(
      practiceTable().getByRole('button', { name: 'Reveal Results (3/5)' })
    ).toHaveProperty('disabled', true);
    fireEvent.click(practiceTable().getByRole('button', { name: 'Next Round' }));
    const steppedDownReveal = practiceTable().getByRole('button', {
      name: 'Reveal Results (5/5)',
    });
    expect(steppedDownReveal).toHaveProperty('disabled', false);
    fireEvent.click(steppedDownReveal);
    expect(practiceTable().getByRole('heading', { name: 'Voting Summary' })).toBeDefined();
  });

  it('takes over the dealer seat from the header before running any dealer round', () => {
    renderTutorial();
    goToStep(4);

    expect(tourGuide().getByRole('heading', { name: 'Become the dealer' })).toBeDefined();
    expect(practiceTable().getAllByRole('img', { name: 'Voted' })).toHaveLength(4);
    expect(practiceTable().queryByRole('button', { name: /Reveal Results/ })).toBeNull();

    // Only Become Dealer pulses, not the neighbouring Go AFK control, which
    // stays locked while the dealer seat is the lesson target.
    const becomeDealer = screen.getByRole('button', { name: 'Become Dealer' });
    const goAfk = screen.getByRole('button', { name: 'Go AFK' });
    expect(becomeDealer.className).toContain('tutorial-attention');
    expect(becomeDealer).toHaveProperty('disabled', false);
    expect(goAfk.className).not.toContain('tutorial-attention');
    expect(goAfk).toHaveProperty('disabled', true);

    fireEvent.click(becomeDealer);

    expect(
      practiceTable().getByRole('heading', { name: 'You are the Dealer' })
    ).toBeDefined();
    expect(screen.getByText("You're now the dealer.")).toBeDefined();
    const dealerButton = screen.getByRole('button', { name: 'Dealer' });
    expect(dealerButton.getAttribute('aria-pressed')).toBe('true');
    expect(dealerButton.className).toContain('outline-ok');
    // Morgan, the former dealer, is now an unvoted player: the round waits for them.
    expect(practiceTable().getByRole('button', { name: 'Reveal Results (3/4)' })).toHaveProperty(
      'disabled',
      true
    );
    expect(practiceTable().getByRole('button', { name: 'Next Round' })).toBeDefined();
    expect(screen.getByText('Task complete')).toBeDefined();

    // Stepping down reverses the lesson state, so the task returns to "Your turn".
    fireEvent.click(dealerButton);
    expect(screen.getByText('Your turn')).toBeDefined();
    expect(screen.getByText('Click Become Dealer.')).toBeDefined();
    expect(tourGuide().queryByText(/Morgan is the dealer/)).toBeNull();
    expect(screen.queryByText('Task complete')).toBeNull();
    expect(screen.getByRole('button', { name: 'Become Dealer' }).className).toContain(
      'tutorial-attention'
    );

    // Taking the seat again after stepping down is still described accurately.
    fireEvent.click(screen.getByRole('button', { name: 'Become Dealer' }));
    expect(screen.getByText("You're now the dealer.")).toBeDefined();
    expect(screen.getByText('Task complete')).toBeDefined();
  });

  it('reveals and resets as dealer, returning the task to Your turn after the round is cleared', () => {
    renderTutorial();
    goToStep(5);

    expect(tourGuide().getByRole('heading', { name: 'Run a round as dealer' })).toBeDefined();
    fireEvent.click(practiceTable().getByRole('button', { name: 'Reveal Results (4/4)' }));
    expect(practiceTable().getByRole('heading', { name: 'Voting Summary' })).toBeDefined();
    expect(screen.getByText('Task complete')).toBeDefined();
    expect(
      screen.getByText(
        'You revealed the results, as before. Keep in mind: When a dealer is present in a room, only they can reveal the results.'
      )
    ).toBeDefined();
    expect(screen.queryByText('Worth knowing:')).toBeNull();
    expect(practiceTable().getByRole('button', { name: 'Reveal Results (4/4)' }).className).toContain(
      'outline-ok'
    );

    fireEvent.click(practiceTable().getByRole('button', { name: 'Next Round' }));
    expect(
      practiceTable().getByRole('heading', { name: 'You are the Dealer' })
    ).toBeDefined();
    expect(screen.getByText('Your turn')).toBeDefined();
    expect(screen.getByText('Click Reveal Results.')).toBeDefined();
    expect(screen.queryByText('Task complete')).toBeNull();
    expect(practiceTable().getByRole('button', { name: 'Reveal Results (4/4)' }).className).toContain(
      'tutorial-attention'
    );
  });

  it('pins the dealer coffee controls only for the active Dealer and AFK lesson', () => {
    renderTutorial();
    goToStep(5);

    // Other dealer lessons keep the real game's hover/focus/touch reveal.
    const runRoundCoffee = practiceTable().getByRole('button', { name: 'Send Alex AFK' });
    expect(runRoundCoffee.className.split(/\s+/)).toContain('opacity-0');
    expect(runRoundCoffee.className.split(/\s+/)).not.toContain('opacity-100');

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    const pinnedCoffee = practiceTable().getByRole('button', { name: 'Send Alex AFK' });
    expect(pinnedCoffee.className.split(/\s+/)).toContain('opacity-100');
    expect(pinnedCoffee.className).toContain('tutorial-attention');

    fireEvent.click(pinnedCoffee);
    // Once the lesson's task is done, the controls return to real-game behaviour.
    const remainingCoffee = practiceTable().getByRole('button', { name: 'Send Priya AFK' });
    expect(remainingCoffee.className.split(/\s+/)).toContain('opacity-0');
    expect(remainingCoffee.className.split(/\s+/)).not.toContain('opacity-100');
  });

  it('locks role toggles that would remove the dealer AFK lesson target', () => {
    renderTutorial();
    goToStep(6);

    const goAfk = screen.getByRole('button', { name: 'Go AFK' });
    const dealer = screen.getByRole('button', { name: 'Dealer' });
    expect(goAfk).toHaveProperty('disabled', true);
    expect(dealer).toHaveProperty('disabled', true);

    fireEvent.click(goAfk);
    expect(practiceTable().getByRole('heading', { name: 'You are the Dealer' })).toBeDefined();
    expect(screen.getByText('Your turn')).toBeDefined();
    expect(
      screen.getByText(
        'Send a player AFK by clicking the coffee mug symbol on their card slot.'
      )
    ).toBeDefined();
    expect(screen.queryByText('Task complete')).toBeNull();
  });

  it('lets the dealer send a player AFK with the pinned coffee control and never bring them back', () => {
    renderTutorial();
    goToStep(6);

    // Each eligible coffee control pulses individually; the row and list do not.
    expect(
      practiceTable().getByRole('button', { name: 'Send Alex AFK' }).className
    ).toContain('tutorial-attention');
    expect(
      practiceTable().getByRole('button', { name: 'Send Priya AFK' }).className
    ).toContain('tutorial-attention');
    expect(
      screen.getByRole('region', { name: 'Players' }).className
    ).not.toContain('tutorial-attention');

    const sendAlexAfk = practiceTable().getByRole('button', { name: 'Send Alex AFK' });
    sendAlexAfk.focus();
    fireEvent.click(sendAlexAfk);
    expect(screen.getByText('Task complete')).toBeDefined();
    expect(practiceTable().getAllByText('AFK')).toHaveLength(2);
    expect(practiceTable().queryByRole('button', { name: 'Send Alex AFK' })).toBeNull();
    // Keyboard focus stays on the surviving player row instead of dropping to
    // the dialog container when the coffee control unmounts.
    expect(document.activeElement).toBe(practiceTable().getByTestId('player-row-alex'));
    // The pulse stops on the remaining controls once the task is complete.
    expect(
      practiceTable().getByRole('button', { name: 'Send Priya AFK' }).className
    ).not.toContain('tutorial-attention');
  });

  it('goes AFK from the header and returns through the real AFK panel, returning the task to Your turn', () => {
    renderTutorial();
    goToStep(7);

    expect(tourGuide().getByRole('heading', { name: 'Go AFK' })).toBeDefined();
    expect(tourGuide().getByText('You may go AFK at any point.')).toBeDefined();
    const goAfk = screen.getByRole('button', { name: 'Go AFK' });
    expect(goAfk.className).toContain('tutorial-attention');
    expect(goAfk).toHaveProperty('disabled', false);
    const becomeDealer = screen.getByRole('button', { name: 'Become Dealer' });
    expect(becomeDealer.className).not.toContain('tutorial-attention');
    expect(becomeDealer).toHaveProperty('disabled', true);
    fireEvent.click(goAfk);
    expect(practiceTable().getByRole('heading', { name: 'You are AFK' })).toBeDefined();
    const afkButton = screen.getByRole('button', { name: 'AFK' });
    expect(afkButton.getAttribute('aria-pressed')).toBe('true');
    expect(afkButton.className).toContain('outline-ok');
    expect(screen.getByText('Task complete')).toBeDefined();
    expect(screen.getByText("You're now AFK.")).toBeDefined();
    expect(screen.getByText('Worth knowing:')).toBeDefined();
    expect(
      screen.getByText(
        "If you've voted in this round, that vote has now been removed. You are also no longer required to vote before the votes can be revealed."
      )
    ).toBeDefined();

    fireEvent.click(practiceTable().getByRole('button', { name: 'Return to Game' }));
    expect(practiceTable().getByRole('heading', { name: 'Cast your vote' })).toBeDefined();
    expect(screen.getByText('Your turn')).toBeDefined();
    expect(screen.getByText('Click Go AFK.')).toBeDefined();
    expect(screen.queryByText('Task complete')).toBeNull();
    expect(screen.getByRole('button', { name: 'Go AFK' }).className).toContain(
      'tutorial-attention'
    );
  });

  it('teaches returning from AFK as its own step', () => {
    renderTutorial();
    goToStep(8);

    expect(tourGuide().getByRole('heading', { name: 'Return to the game' })).toBeDefined();
    expect(screen.getByText('Click Return to Game.')).toBeDefined();
    expect(practiceTable().getByRole('heading', { name: 'You are AFK' })).toBeDefined();
    const returnButton = practiceTable().getByRole('button', { name: 'Return to Game' });
    // The cue is on the Return to Game button, not the AFK panel.
    expect(returnButton.className).toContain('tutorial-attention');
    expect(
      practiceTable().getByRole('heading', { name: 'You are AFK' }).closest('.tutorial-attention')
    ).toBeNull();

    fireEvent.click(returnButton);
    expect(practiceTable().getByRole('heading', { name: 'Cast your vote' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Go AFK' }).getAttribute('aria-pressed')).toBe(
      'false'
    );
    expect(practiceTable().queryByRole('button', { name: /Reveal Results/ })).toBeNull();
    expect(screen.getByText('Task complete')).toBeDefined();
  });

  it('finishes on the recap, resetting the practice table on request', async () => {
    const { onClose } = renderTutorial();
    goToStep(9);

    expect(tourGuide().getByRole('heading', { name: 'You’re ready to play' })).toBeDefined();
    expect(
      tourGuide().getByText("That's the loop: vote, reveal, next round.")
    ).toBeDefined();
    expect(
      tourGuide().getByText(
        'You may replay this tutorial by clicking "How to play" in a room or "New here? Take the tour" on the join screen.'
      )
    ).toBeDefined();
    expect(tourGuide().queryByRole('heading', { name: 'Player' })).toBeNull();
    expect(tourGuide().queryByRole('heading', { name: 'Dealer' })).toBeNull();
    expect(tourGuide().queryByRole('heading', { name: 'AFK' })).toBeNull();

    fireEvent.click(practiceTable().getByRole('button', { name: 'Reveal Results (5/5)' }));
    expect(screen.getByText('Voting Summary')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(practiceTable().getByRole('heading', { name: 'Cast your vote' })).toBeDefined();
    expect(practiceTable().getByRole('button', { name: 'Reveal Results (5/5)' })).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('resets the practice fixture and task state when navigating back to a step', () => {
    renderTutorial();
    goToStep(1);
    fireEvent.click(practiceTable().getByRole('button', { name: '5' }));
    expect(screen.getByText('Task complete')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(tourGuide().getByRole('heading', { name: 'Cast your vote' })).toBeDefined();
    expect(screen.getByText('Click a card to cast your vote.')).toBeDefined();
    expect(practiceTable().getAllByRole('img', { name: 'Voted' })).toHaveLength(4);
  });

  it('keeps focus on the guide heading when Reset changes the practice view', () => {
    renderTutorial();
    goToStep(2);

    fireEvent.click(practiceTable().getByRole('button', { name: 'Reveal Results (5/5)' }));
    expect(practiceTable().getByRole('heading', { name: 'Voting Summary' })).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    const guideHeading = tourGuide().getByRole('heading', { name: 'Reveal results' });
    expect(document.activeElement).toBe(guideHeading);
  });

  it('dismisses the card-guide tooltip without closing the tour', async () => {
    const { onClose } = renderTutorial();
    goToStep(1);

    const guide = screen.getByRole('button', { name: 'Card guide' });
    fireEvent.click(guide);
    const tooltip = await screen.findByRole('tooltip');
    const tooltipLayer = tooltip.closest('[data-tooltip-layer]') as HTMLElement;
    // The tooltip layer is scoped to the tutorial so a live room's tooltip
    // left open behind the dialog cannot shield Escape from closing the tour.
    expect(tooltipLayer.getAttribute('data-tooltip-layer')).toBe('tutorial');
    // The modal sets pointer-events: none on body, so the portaled tooltip
    // must explicitly opt back into pointer events.
    expect(tooltipLayer.style.pointerEvents).toBe('auto');

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
    expect(screen.getByRole('dialog', { name: 'How to play' })).toBeDefined();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(guide);
    const reopenedTooltip = await screen.findByRole('tooltip');
    fireEvent.pointerDown(reopenedTooltip);
    // A press inside the tooltip is tooltip interaction: the tooltip stays
    // open and the surrounding tour dialog stays open too.
    expect(screen.getByRole('tooltip')).toBeDefined();
    expect(screen.getByRole('dialog', { name: 'How to play' })).toBeDefined();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('integrates the guide into the task and step-navigation panel on mobile', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      }))
    );
    renderTutorial();

    const footer = screen.getByTestId('tutorial-footer-panel');
    expect(footer.className).toContain('max-h-[60dvh]');
    const scrollRegion = within(footer).getByTestId('tutorial-footer-scroll');
    const guide = within(footer).getByRole('complementary', { name: 'Tour guide' });
    expect(within(guide).getByRole('heading', { name: 'Welcome to the table' })).toBeDefined();
    expect(
      within(guide).getByText(
        'A round is simple: players vote, someone reveals the results, and the team discusses before starting the next one.'
      )
    ).toBeDefined();
    expect(within(guide).getByRole('button', { name: 'Reset' })).toBeDefined();
    expect(within(footer).getByText('Step 1 of 10')).toBeDefined();
    const back = within(footer).getByRole('button', { name: 'Back' });
    const next = within(footer).getByRole('button', { name: 'Next' });
    expect(back).toBeDefined();
    expect(next).toBeDefined();
    expect(scrollRegion.className).toContain('overflow-y-auto');
    expect(scrollRegion.contains(guide)).toBe(true);
    // Navigation stays outside the scrolling guide/task region so long feedback
    // cannot push Back/Next below the viewport on short screens.
    expect(scrollRegion.contains(back)).toBe(false);
    expect(scrollRegion.contains(next)).toBe(false);
    expect(screen.getByRole('region', { name: 'Practice table' }).contains(guide)).toBe(false);
  });

  it('scrolls the mobile footer task feedback into view on completion and returns to the guide top on step changes', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      }))
    );
    const scrollTo = vi.fn(function (this: HTMLElement, options?: ScrollToOptions) {
      if (options && typeof options.top === 'number') this.scrollTop = options.top;
    });
    const originalScrollTo = HTMLElement.prototype.scrollTo;
    Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
      configurable: true,
      writable: true,
      value: scrollTo,
    });
    try {
      renderTutorial();
      goToStep(4);
      const footer = screen.getByTestId('tutorial-footer-scroll');
      const task = within(footer).getByRole('status');
      Object.defineProperty(footer, 'scrollHeight', { configurable: true, value: 600 });
      Object.defineProperty(footer, 'clientHeight', { configurable: true, value: 207 });
      const footerRect = {
        top: 100,
        bottom: 307,
        height: 207,
        left: 0,
        right: 320,
        width: 320,
        x: 0,
        y: 100,
        toJSON: () => ({}),
      } as DOMRect;
      const taskRect = {
        top: 380,
        bottom: 500,
        height: 120,
        left: 0,
        right: 288,
        width: 288,
        x: 0,
        y: 380,
        toJSON: () => ({}),
      } as DOMRect;
      vi.spyOn(footer, 'getBoundingClientRect').mockReturnValue(footerRect);
      vi.spyOn(task, 'getBoundingClientRect').mockReturnValue(taskRect);
      scrollTo.mockClear();

      fireEvent.click(screen.getByRole('button', { name: 'Become Dealer' }));
      await waitFor(() => expect(footer.scrollTop).toBeGreaterThan(0));

      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      await waitFor(() => expect(footer.scrollTop).toBe(0));
    } finally {
      vi.restoreAllMocks();
      if (originalScrollTo) {
        Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
          configurable: true,
          writable: true,
          value: originalScrollTo,
        });
      } else {
        delete (HTMLElement.prototype as Partial<HTMLElement>).scrollTo;
      }
    }
  });

  it('returns the practice scroll area to the top when the next step has no target inside it', async () => {
    renderTutorial();
    goToStep(6);
    const scroll = screen.getByTestId('tutorial-body-scroll');
    const scrollTo = vi.fn(function (this: HTMLElement, options?: ScrollToOptions) {
      if (options && typeof options.top === 'number') this.scrollTop = options.top;
    });
    Object.defineProperty(scroll, 'scrollTo', {
      configurable: true,
      writable: true,
      value: scrollTo,
    });

    // Simulate the previous step (Dealer and AFK) having scrolled the body
    // down to the player-row coffee controls.
    scroll.scrollTop = 480;
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));

    const afkHeading = tourGuide().getByRole('heading', { name: 'Go AFK' });
    expect(afkHeading).toBeDefined();
    // The Go AFK target is in the header/menu, outside the scroll area.
    await waitFor(() => expect(scroll.scrollTop).toBe(0));
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
  });

  it('scrolls the re-armed target into view when the step is reset', async () => {
    const scrollIntoView = vi.fn();
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
    try {
      renderTutorial();
      goToStep(2);
      await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
      scrollIntoView.mockClear();

      fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
      await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
    } finally {
      if (originalScrollIntoView) {
        HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
      } else {
        delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
      }
    }
  });

  it('keeps step navigation visible when task feedback expands at the minimum supported viewport', async () => {
    const originalWidth = window.innerWidth;
    const originalHeight = window.innerHeight;
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      }))
    );
    try {
      Object.defineProperty(window, 'innerWidth', { value: 320, configurable: true });
      Object.defineProperty(window, 'innerHeight', { value: 440, configurable: true });
      renderTutorial();
      goToStep(4);
      expect(screen.queryByRole('alert')).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Become Dealer' }));
      expect(screen.getByText('Task complete')).toBeDefined();
      expect(screen.queryByRole('alert')).toBeNull();

      const footer = screen.getByTestId('tutorial-footer-panel');
      const scrollRegion = within(footer).getByTestId('tutorial-footer-scroll');
      const next = within(footer).getByRole('button', { name: 'Next' });
      expect(scrollRegion.contains(next)).toBe(false);
      expect(footer.contains(within(footer).getByText('Worth knowing:'))).toBe(true);
      expect(scrollRegion.contains(within(footer).getByText('Worth knowing:'))).toBe(true);
    } finally {
      Object.defineProperty(window, 'innerWidth', { value: originalWidth, configurable: true });
      Object.defineProperty(window, 'innerHeight', { value: originalHeight, configurable: true });
    }
  });

  it('restores focus to the guide heading when the layout crosses the desktop breakpoint', async () => {
    let listener: ((event: { matches: boolean }) => void) | undefined;
    const mediaQuery = {
      matches: true,
      addEventListener: (_: string, cb: (event: { matches: boolean }) => void) => {
        listener = cb;
      },
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue(mediaQuery));
    renderTutorial();

    const desktopHeading = await screen.findByRole('heading', {
      name: 'Welcome to the table',
    });
    await waitFor(() => expect(document.activeElement).toBe(desktopHeading));

    act(() => listener?.({ matches: false }));
    const mobileHeading = await screen.findByRole('heading', {
      name: 'Welcome to the table',
    });
    expect(mobileHeading).not.toBe(desktopHeading);
    await waitFor(() => expect(document.activeElement).toBe(mobileHeading));

    // A control that survives the layout swap keeps its focus.
    const next = screen.getByRole('button', { name: 'Next' });
    next.focus();
    act(() => listener?.({ matches: true }));
    expect(document.activeElement).toBe(next);
  });

  it('restores focus to the guide heading when the dialog container holds focus after a warning is dismissed', async () => {
    const originalWidth = window.innerWidth;
    const originalHeight = window.innerHeight;
    try {
      renderTutorial();
      const heading = await screen.findByRole('heading', {
        name: 'Welcome to the table',
      });
      await waitFor(() => expect(document.activeElement).toBe(heading));

      Object.defineProperty(window, 'innerHeight', { value: 360, configurable: true });
      fireEvent(window, new Event('resize'));
      expect(screen.getByRole('heading', { name: 'View too small' })).toBeDefined();

      // Simulate Radix FocusScope moving focus to Dialog.Content while the
      // focused heading is unmounted during the layout swap.
      const dialog = screen.getByRole('dialog', { name: 'How to play' });
      dialog.focus();
      expect(document.activeElement).toBe(dialog);

      Object.defineProperty(window, 'innerHeight', { value: 768, configurable: true });
      fireEvent(window, new Event('resize'));
      const restoredHeading = await screen.findByRole('heading', {
        name: 'Welcome to the table',
      });
      await waitFor(() => expect(document.activeElement).toBe(restoredHeading));
    } finally {
      Object.defineProperty(window, 'innerWidth', { value: originalWidth, configurable: true });
      Object.defineProperty(window, 'innerHeight', { value: originalHeight, configurable: true });
    }
  });

  it('reuses the real mobile menu for role controls and skipping the tour', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      }))
    );
    const { onClose } = renderTutorial();
    goToStep(7);

    // Lesson cues on a header role control pulse the menu trigger too, since
    // the actual controls live inside the shared drawer on narrow screens.
    const menuTrigger = screen.getByTestId('tutorial-header-menu-toggle');
    expect(menuTrigger.className).toContain('tutorial-attention');

    fireEvent.click(menuTrigger);
    const menu = screen.getByRole('dialog', { name: 'Menu' });
    expect(within(menu).getByRole('region', { name: 'Game' })).toBeDefined();
    expect(within(menu).getByRole('region', { name: 'Tour' })).toBeDefined();
    expect(within(menu).queryByRole('region', { name: 'Status' })).toBeNull();
    expect(within(menu).getByTestId('tutorial-toggle-afk')).toHaveProperty('disabled', false);
    expect(within(menu).getByTestId('tutorial-toggle-dealer')).toHaveProperty('disabled', true);

    fireEvent.click(within(menu).getByTestId('tutorial-toggle-afk'));
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull();
    expect(practiceTable().getByRole('heading', { name: 'You are AFK' })).toBeDefined();
    expect(screen.getByText('Task complete')).toBeDefined();

    fireEvent.click(menuTrigger);
    const secondMenu = screen.getByRole('dialog', { name: 'Menu' });
    fireEvent.click(within(secondMenu).getByRole('button', { name: 'Skip tour' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('points narrow-screen learners to the menu for role-toggle lessons', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      }))
    );

    renderTutorial();
    goToStep(4);
    expect(
      tourGuide().getByText(
        'Open the menu and click the "Become Dealer" button to take the seat.'
      )
    ).toBeDefined();
    expect(screen.getByText('Open the menu and click Become Dealer.')).toBeDefined();

    cleanup();
    renderTutorial();
    goToStep(7);
    expect(screen.getByText('Open the menu and click Go AFK.')).toBeDefined();
    expect(tourGuide().getByText('You may go AFK at any point.')).toBeDefined();
  });

  it('labels Skip and Finish as returning to the room when opened from a room', async () => {
    const { onClose } = renderTutorial(true);

    fireEvent.click(screen.getByRole('button', { name: 'Skip and return to room' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    cleanup();

    const second = renderTutorial(true);
    goToStep(9);
    const finish = screen.getByRole('button', { name: 'Finish and return to room' });
    // The long return label wraps onto its own full-width row on narrow
    // screens and never wraps inside the fixed-height button.
    expect(finish.className).toContain('w-full');
    expect(finish.className).toContain('sm:w-auto');
    expect(finish.className).toContain('whitespace-nowrap');
    expect(screen.getByTestId('tutorial-footer-panel').className).toBeDefined();
    expect(screen.getByRole('button', { name: 'Back' }).parentElement?.className).toContain(
      'flex-wrap'
    );
    fireEvent.click(finish);
    await waitFor(() => expect(second.onClose).toHaveBeenCalledTimes(1));
  });

  it('shows a warning on too-small viewports and restores the tour after resizing', async () => {
    const originalWidth = window.innerWidth;
    const originalHeight = window.innerHeight;
    const scrollIntoView = vi.fn();
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
    try {
      // Start large enough, on a step whose pulsing target lives in the
      // dialog's scroll area rather than the footer.
      Object.defineProperty(window, 'innerWidth', { value: 1024, configurable: true });
      Object.defineProperty(window, 'innerHeight', { value: 768, configurable: true });
      const { onClose } = renderTutorial(true);
      goToStep(1);
      await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
      scrollIntoView.mockClear();

      Object.defineProperty(window, 'innerWidth', { value: 844, configurable: true });
      Object.defineProperty(window, 'innerHeight', { value: 360, configurable: true });
      fireEvent(window, new Event('resize'));
      expect(screen.getByRole('alert')).toBeDefined();
      expect(screen.getByRole('heading', { name: 'View too small' })).toBeDefined();
      expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
      const skipAndReturn = screen.getByRole('button', { name: 'Skip and return to room' });
      // The long return label wraps in the warning card instead of being
      // clipped by its fixed height.
      expect(skipAndReturn.className).toContain('w-full');
      expect(skipAndReturn.className).toContain('min-h-10');
      expect(skipAndReturn.className).toContain('leading-tight');
      await waitFor(() =>
        expect(document.activeElement).toBe(
          screen.getByRole('heading', { name: 'View too small' })
        )
      );

      Object.defineProperty(window, 'innerHeight', { value: 768, configurable: true });
      fireEvent(window, new Event('resize'));
      expect(await screen.findByRole('button', { name: 'Next' })).toBeDefined();
      // The remounted scroll container must pick up scrolling again.
      await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
      fireEvent.click(screen.getByRole('button', { name: 'Skip and return to room' }));
      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    } finally {
      Object.defineProperty(window, 'innerWidth', { value: originalWidth, configurable: true });
      Object.defineProperty(window, 'innerHeight', { value: originalHeight, configurable: true });
      if (originalScrollIntoView) {
        HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
      } else {
        delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
      }
    }
  });

  it('closes via Skip tour, Finish, and Escape', async () => {
    const { onClose } = renderTutorial();
    fireEvent.click(screen.getByRole('button', { name: 'Skip tour' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    cleanup();

    const second = renderTutorial();
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'How to play' }), { key: 'Escape' });
    await waitFor(() => expect(second.onClose).toHaveBeenCalledTimes(1));
  });

  it('still closes on Escape when a live-room tooltip layer is left behind', async () => {
    // Simulate a pinned card-guide tooltip from the room behind the dialog.
    const backgroundTooltip = document.createElement('div');
    backgroundTooltip.setAttribute('data-tooltip-layer', '');
    document.body.appendChild(backgroundTooltip);
    try {
      const { onClose } = renderTutorial();
      fireEvent.keyDown(screen.getByRole('dialog', { name: 'How to play' }), {
        key: 'Escape',
      });
      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    } finally {
      backgroundTooltip.remove();
    }
  });
});
