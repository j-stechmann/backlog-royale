import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PlayerList } from './PlayerList';
import { ROLES } from '../constants';
import type { User } from '../hooks/useBacklogRoyale';

describe('PlayerList', () => {
  const votedPlayers: User[] = [
    { id: '1', name: 'Alice', role: ROLES.PLAYER, hasVoted: true, vote: '5' },
    { id: '2', name: 'Bob', role: ROLES.PLAYER, hasVoted: true, vote: '8' },
  ];

  const baseProps = {
    currentUserID: '1',
    reveal: false,
    onReveal: vi.fn(),
    onReset: vi.fn(),
    onToggleAFK: vi.fn(),
  };

  it('shows Reveal Results and Next Round buttons when the viewer is the dealer', () => {
    render(
      <PlayerList
        {...baseProps}
        users={votedPlayers}
        isDealer={true}
        canManageRound={true}
      />
    );
    expect(screen.getByText('Reveal Results (2/2)')).toBeDefined();
    expect(screen.getByText('Next Round')).toBeDefined();
  });

  it('hides Reveal Results and Next Round buttons for a non-dealer when a dealer is present', () => {
    render(
      <PlayerList
        {...baseProps}
        users={votedPlayers}
        isDealer={false}
        canManageRound={false}
      />
    );
    expect(screen.queryByText(/Reveal Results/)).toBeNull();
    expect(screen.queryByText('Next Round')).toBeNull();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.getByRole('region', { name: 'Players' })).toBeDefined();
  });

  it('shows Reveal Results and Next Round buttons for a player when no dealer is present', () => {
    render(
      <PlayerList
        {...baseProps}
        users={votedPlayers}
        isDealer={false}
        canManageRound={true}
      />
    );
    expect(screen.getByText('Reveal Results (2/2)')).toBeDefined();
    expect(screen.getByText('Next Round')).toBeDefined();
  });

  it('counts only players in the voting progress label', () => {
    const users: User[] = [
      { id: '1', name: 'Alice', role: ROLES.PLAYER, hasVoted: true, vote: '5' },
      { id: '2', name: 'Bob', role: ROLES.PLAYER, hasVoted: false },
      { id: '3', name: 'Dave', role: ROLES.DEALER, hasVoted: true, vote: '8' },
      { id: '4', name: 'Eve', role: ROLES.AFK, hasVoted: true, vote: '3' },
    ];
    render(
      <PlayerList
        {...baseProps}
        currentUserID="3"
        users={users}
        isDealer={true}
        canManageRound={true}
      />
    );
    expect(screen.getByText('Reveal Results (1/2)')).toHaveProperty('disabled', true);
  });

  it('disables Reveal Results until all players have voted', () => {
    const players: User[] = [
      { id: '1', name: 'Alice', role: ROLES.PLAYER, hasVoted: true, vote: '5' },
      { id: '2', name: 'Bob', role: ROLES.PLAYER, hasVoted: false },
    ];
    render(
      <PlayerList
        {...baseProps}
        users={players}
        isDealer={false}
        canManageRound={true}
      />
    );
    expect(screen.getByText('Reveal Results (1/2)')).toHaveProperty('disabled', true);
  });

  it('disables reveal, reset, and AFK toggle actions when disabled', () => {
    const onReveal = vi.fn();
    const onReset = vi.fn();
    const onToggleAFK = vi.fn();
    render(
      <PlayerList
        {...baseProps}
        users={votedPlayers}
        isDealer={true}
        canManageRound={true}
        disabled
        onReveal={onReveal}
        onReset={onReset}
        onToggleAFK={onToggleAFK}
      />
    );

    const reveal = screen.getByText('Reveal Results (2/2)').closest('button')!;
    const reset = screen.getByText('Next Round').closest('button')!;
    expect(reveal.hasAttribute('disabled')).toBe(true);
    expect(reset.hasAttribute('disabled')).toBe(true);
    fireEvent.click(reveal);
    fireEvent.click(reset);
    expect(onReveal).not.toHaveBeenCalled();
    expect(onReset).not.toHaveBeenCalled();

    const afkButtons = screen.getAllByRole('button', { name: /^Send .+ AFK$/ });
    expect(afkButtons.length).toBeGreaterThan(0);
    for (const button of afkButtons) {
      expect(button.hasAttribute('disabled')).toBe(true);
      fireEvent.click(button);
    }
    expect(onToggleAFK).not.toHaveBeenCalled();
  });

  it('keeps the dealer AFK action visible and labelled when requested for the practice table', () => {
    const onToggleAFK = vi.fn();
    render(
      <PlayerList
        {...baseProps}
        users={votedPlayers}
        isDealer={true}
        canManageRound={true}
        revealDealerActions={true}
        onToggleAFK={onToggleAFK}
      />
    );

    const sendBobAfk = screen.getByRole('button', { name: 'Send Bob AFK' });
    expect(sendBobAfk.className).toContain('opacity-100');
    fireEvent.click(sendBobAfk);
    expect(onToggleAFK).toHaveBeenCalledWith('2');
  });

  it('moves keyboard focus to the player row when the AFK action unmounts the button', () => {
    const onToggleAFK = vi.fn();
    render(
      <PlayerList
        {...baseProps}
        users={votedPlayers}
        isDealer={true}
        canManageRound={true}
        revealDealerActions={true}
        onToggleAFK={onToggleAFK}
      />
    );

    const sendBobAfk = screen.getByRole('button', { name: 'Send Bob AFK' });
    const bobRow = screen.getByTestId('player-row-2');
    sendBobAfk.focus();
    // Keyboard activation (or a synthetic click without a pointer press) moves
    // focus to the row even if the click event carries a nonzero detail.
    fireEvent.keyDown(sendBobAfk, { key: 'Enter' });
    fireEvent.click(sendBobAfk, { detail: 1 });
    expect(onToggleAFK).toHaveBeenCalledWith('2');
    expect(document.activeElement).toBe(bobRow);

    // Pointer activation leaves focus on the control instead of moving it to the row.
    sendBobAfk.focus();
    fireEvent.pointerDown(sendBobAfk);
    fireEvent.click(sendBobAfk, { detail: 0 });
    expect(document.activeElement).toBe(sendBobAfk);
    expect(document.activeElement).not.toBe(bobRow);
  });

  it('invokes onReveal and onReset when buttons are clicked (no dealer present)', () => {
    const onReveal = vi.fn();
    const onReset = vi.fn();
    render(
      <PlayerList
        {...baseProps}
        users={votedPlayers}
        onReveal={onReveal}
        onReset={onReset}
        isDealer={false}
        canManageRound={true}
      />
    );
    fireEvent.click(screen.getByText('Reveal Results (2/2)'));
    expect(onReveal).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('Next Round'));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});