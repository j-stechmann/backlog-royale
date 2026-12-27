import { describe, it, expect, vi } from 'vitest';
import type { ComponentProps } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { VotingPanel } from './VotingPanel';
import { ROLES } from '../constants';
import type { User } from '../hooks/useBacklogRoyale';

describe('VotingPanel', () => {
  const mockUsers: User[] = [
    { id: '1', name: 'Alice', role: ROLES.PLAYER, hasVoted: true, vote: '5' },
    { id: '2', name: 'Bob', role: ROLES.PLAYER, hasVoted: true, vote: '8' },
    { id: '3', name: 'Charlie', role: ROLES.PLAYER, hasVoted: true, vote: '5' },
  ];

  const baseProps = {
    selectedVote: null,
    onVote: vi.fn(),
    onReturnToGame: vi.fn(),
    roundKey: 'test-room:instance-a:0',
  };

  it('disables voting cards while no server state is available', () => {
    const onVote = vi.fn();
    render(
      <VotingPanel
        {...baseProps}
        onVote={onVote}
        isAFK={false}
        isDealer={false}
        reveal={false}
        users={[]}
        disabled
      />
    );
    const card = screen.getByRole('button', { name: '5' });
    expect(card.hasAttribute('disabled')).toBe(true);
    fireEvent.click(card);
    expect(onVote).not.toHaveBeenCalled();
  });

  it('disables the AFK return-to-game button when disabled', () => {
    const onReturnToGame = vi.fn();
    render(
      <VotingPanel
        {...baseProps}
        onReturnToGame={onReturnToGame}
        isAFK={true}
        isDealer={false}
        reveal={false}
        users={mockUsers}
        disabled
      />
    );
    const button = screen.getByRole('button', { name: 'Return to Game' });
    expect(button.hasAttribute('disabled')).toBe(true);
    fireEvent.click(button);
    expect(onReturnToGame).not.toHaveBeenCalled();
  });

  it('shows the voting cards for a player when not revealed', () => {
    render(
      <VotingPanel
        {...baseProps}
        isAFK={false}
        isDealer={false}
        reveal={false}
        users={mockUsers}
      />
    );
    expect(screen.getByRole('heading', { name: 'Cast your vote' })).toBeDefined();
    expect(screen.queryByRole('heading', { name: 'Voting Summary' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'You are the Dealer' })).toBeNull();
    const subline = screen.getByText('Select a card to point this story');
    const guideButton = screen.getByRole('button', { name: 'Card guide' });
    expect(subline.parentElement?.contains(guideButton)).toBe(true);
  });

  it('resets the card guide on reveal, next round, and role change', () => {
    const renderPanel = (overrides: Partial<ComponentProps<typeof VotingPanel>> = {}) => (
      <VotingPanel
        {...baseProps}
        isAFK={false}
        isDealer={false}
        reveal={false}
        users={mockUsers}
        {...overrides}
      />
    );
    const { rerender } = render(renderPanel());

    fireEvent.click(screen.getByRole('button', { name: 'Card guide' }));
    expect(screen.getByRole('tooltip')).toBeDefined();

    rerender(renderPanel({ reveal: true }));
    rerender(renderPanel());
    expect(screen.queryByRole('tooltip')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Card guide' }));
    expect(screen.getByRole('tooltip')).toBeDefined();

    rerender(renderPanel({ isDealer: true }));
    rerender(renderPanel());
    expect(screen.queryByRole('tooltip')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Card guide' }));
    expect(screen.getByRole('tooltip')).toBeDefined();

    rerender(renderPanel({ roundKey: 'test-room:instance-a:1' }));
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('shows the VoteSummary to a regular player after reveal', () => {
    render(
      <VotingPanel
        {...baseProps}
        isAFK={false}
        isDealer={false}
        reveal={true}
        users={mockUsers}
      />
    );
    expect(screen.getByRole('heading', { name: 'Voting Summary' })).toBeDefined();
    expect(screen.getAllByText('2').length).toBeGreaterThan(0);
    expect(screen.getAllByText('1').length).toBeGreaterThan(0);
    expect(screen.queryByRole('heading', { name: 'Cast your vote' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Abstain' })).toBeNull();
  });

  it('shows the VoteSummary to the dealer after reveal', () => {
    render(
      <VotingPanel
        {...baseProps}
        isAFK={false}
        isDealer={true}
        reveal={true}
        users={mockUsers}
      />
    );
    expect(screen.getByRole('heading', { name: 'Voting Summary' })).toBeDefined();
    expect(screen.queryByRole('heading', { name: 'You are the Dealer' })).toBeNull();
  });

  it('shows the dealer panel to the dealer before reveal', () => {
    render(
      <VotingPanel
        {...baseProps}
        isAFK={false}
        isDealer={true}
        reveal={false}
        users={mockUsers}
      />
    );
    expect(screen.getByRole('heading', { name: 'You are the Dealer' })).toBeDefined();
    expect(screen.queryByRole('heading', { name: 'Voting Summary' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Abstain' })).toBeNull();
  });

  it('shows the AFK panel when the user is AFK, even after reveal', () => {
    render(
      <VotingPanel
        {...baseProps}
        isAFK={true}
        isDealer={false}
        reveal={true}
        users={mockUsers}
      />
    );
    expect(screen.getByText('You are AFK')).toBeDefined();
    expect(screen.queryByText('Voting Summary')).toBeNull();
  });

  it('renders an Abstain card that fires onVote("A") when clicked', () => {
    const onVote = vi.fn();
    render(
      <VotingPanel
        {...baseProps}
        onVote={onVote}
        isAFK={false}
        isDealer={false}
        reveal={false}
        users={mockUsers}
      />
    );
    const abstainCard = screen.getByRole('button', { name: 'Abstain' });
    expect(abstainCard).toBeDefined();
    fireEvent.click(abstainCard);
    expect(onVote).toHaveBeenCalledWith('A');
  });

  it('marks the hidden layers aria-hidden and inert after reveal', () => {
    const { container } = render(
      <VotingPanel
        {...baseProps}
        isAFK={false}
        isDealer={false}
        reveal={true}
        users={mockUsers}
      />
    );
    expect(screen.getByText('Cast your vote').closest('[aria-hidden]')).not.toBeNull();
    expect(screen.getByText('Cast your vote').closest('[inert]')).not.toBeNull();
    const abstainButton = container.querySelector('[aria-label="Abstain"]');
    expect(abstainButton).not.toBeNull();
    expect(abstainButton!.closest('[inert]')).not.toBeNull();
    expect(screen.getByText('You are the Dealer').closest('[inert]')).not.toBeNull();
  });

  it('moves focus to the summary heading on reveal', () => {
    const { rerender } = render(
      <VotingPanel
        {...baseProps}
        isAFK={false}
        isDealer={false}
        reveal={false}
        users={mockUsers}
      />
    );
    rerender(
      <VotingPanel
        {...baseProps}
        isAFK={false}
        isDealer={false}
        reveal={true}
        users={mockUsers}
      />
    );
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Voting Summary' }));
  });

  it('moves focus to the vote-grid heading on next round', () => {
    const { rerender } = render(
      <VotingPanel
        {...baseProps}
        isAFK={false}
        isDealer={false}
        reveal={true}
        users={mockUsers}
      />
    );
    rerender(
      <VotingPanel
        {...baseProps}
        isAFK={false}
        isDealer={false}
        reveal={false}
        users={mockUsers}
      />
    );
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Cast your vote' }));
  });

  it('moves focus to the dealer heading when the dealer role is taken', () => {
    const { rerender } = render(
      <VotingPanel
        {...baseProps}
        isAFK={false}
        isDealer={false}
        reveal={false}
        users={mockUsers}
      />
    );
    rerender(
      <VotingPanel
        {...baseProps}
        isAFK={false}
        isDealer={true}
        reveal={false}
        users={mockUsers}
      />
    );
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'You are the Dealer' }));
  });

  it('does not steal focus on initial mount', () => {
    render(
      <VotingPanel
        {...baseProps}
        isAFK={false}
        isDealer={false}
        reveal={true}
        users={mockUsers}
      />
    );
    expect(document.activeElement).toBe(document.body);
  });

  it('layers crossfade via opacity and visibility transitions', () => {
    const { container } = render(
      <VotingPanel
        {...baseProps}
        isAFK={false}
        isDealer={false}
        reveal={true}
        users={mockUsers}
      />
    );
    const layers = container.firstElementChild!.children;
    expect(layers.length).toBe(3);
    for (const layer of layers) {
      expect(layer.className).toContain('transition-[opacity,visibility]');
    }
  });
});
