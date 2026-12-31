import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { UserStatus } from './UserStatus';
import { ROLES } from '../constants';

const baseProps = {
  role: ROLES.PLAYER,
  hasVoted: true,
  vote: '5',
  reveal: false,
  isDealerAction: false,
  onToggleAFK: vi.fn(),
};

describe('UserStatus', () => {
  it('shows the logo card back for a hidden vote without leaking the value', () => {
    const { container } = render(<UserStatus {...baseProps} />);

    expect(screen.getByRole('img', { name: 'Voted' })).toBeDefined();
    expect(container.querySelector('svg')).not.toBeNull();
    expect(screen.queryByText('5')).toBeNull();
  });

  it('shows an empty slot when the player has not voted', () => {
    render(<UserStatus {...baseProps} hasVoted={false} vote={undefined} />);

    expect(screen.queryByRole('img', { name: 'Voted' })).toBeNull();
  });

  it('makes the dealer AFK action reachable by focus and touch, and pins it when requested', () => {
    const { rerender } = render(
      <UserStatus
        {...baseProps}
        isDealerAction={true}
        dealerActionLabel="Send Alex AFK"
      />
    );
    const action = screen.getByRole('button', { name: 'Send Alex AFK' });
    expect(action.getAttribute('title')).toBe('Send Alex AFK');
    expect(action.className).toContain('group-hover/status:opacity-100');
    expect(action.className).toContain('focus-visible:opacity-100');
    expect(action.className).toContain('[@media(hover:none)]:opacity-100');
    expect(action.className).toContain('[@media(any-pointer:coarse)]:opacity-100');
    // On hover-less and touch-capable devices the action sits beside the status
    // instead of covering it.
    expect(action.className).toContain('[@media(hover:none)]:static');
    expect(action.className).toContain('[@media(hover:none)]:order-last');
    expect(action.className).toContain('[@media(any-pointer:coarse)]:static');
    expect(action.className).toContain('[@media(any-pointer:coarse)]:order-last');
    expect(action.parentElement?.className).toContain('[@media(hover:none)]:w-auto');
    expect(action.parentElement?.className).toContain('[@media(any-pointer:coarse)]:w-auto');

    rerender(
      <UserStatus
        {...baseProps}
        isDealerAction={true}
        showDealerAction={true}
        dealerActionLabel="Send Alex AFK"
      />
    );
    expect(
      screen.getByRole('button', { name: 'Send Alex AFK' }).className
    ).toContain('opacity-100');
  });

  it('reports whether the dealer AFK action was activated from the keyboard', () => {
    const onToggleAFK = vi.fn();
    render(
      <UserStatus
        {...baseProps}
        isDealerAction={true}
        dealerActionLabel="Send Alex AFK"
        onToggleAFK={onToggleAFK}
      />
    );

    const action = screen.getByRole('button', { name: 'Send Alex AFK' });
    fireEvent.click(action);
    expect(onToggleAFK).toHaveBeenLastCalledWith(true);
    fireEvent.click(action, { detail: 1 });
    expect(onToggleAFK).toHaveBeenLastCalledWith(false);
  });

  it('shows the revealed vote card once results are revealed', () => {
    render(<UserStatus {...baseProps} reveal={true} />);

    expect(screen.queryByRole('img', { name: 'Voted' })).toBeNull();
    expect(screen.getAllByText('5').length).toBeGreaterThan(0);
  });
});
