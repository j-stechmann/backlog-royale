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

  it('reports keyboard and non-pointer activation independently of click detail', () => {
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
    // Keyboard activation resets any earlier pointer state and counts as
    // keyboard even when the browser/synthetic click carries detail 1.
    fireEvent.keyDown(action, { key: 'Enter' });
    fireEvent.click(action, { detail: 1 });
    expect(onToggleAFK).toHaveBeenLastCalledWith(true);

    // A preceding pointerdown marks the click as pointer-driven even when the
    // click itself has detail 0.
    fireEvent.pointerDown(action);
    fireEvent.click(action, { detail: 0 });
    expect(onToggleAFK).toHaveBeenLastCalledWith(false);

    // Assistive/synthetic clicks without pointerdown keep focus management on.
    fireEvent.click(action, { detail: 1 });
    expect(onToggleAFK).toHaveBeenLastCalledWith(true);
  });

  it('ignores secondary pointer presses when tracking activation modality', () => {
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
    fireEvent.pointerDown(action, { button: 2 });
    fireEvent.pointerUp(action, { button: 2 });
    fireEvent.click(action, { detail: 1 });
    expect(onToggleAFK).toHaveBeenLastCalledWith(true);
  });

  it('clears pointer modality after a cancelled or clickless pointer press', () => {
    vi.useFakeTimers();
    try {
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

      // A cancelled pointer press (e.g. touch scroll) must not leak into a
      // later assistive click.
      fireEvent.pointerDown(action);
      fireEvent.pointerCancel(action);
      fireEvent.click(action, { detail: 1 });
      expect(onToggleAFK).toHaveBeenLastCalledWith(true);

      // A pointer press released outside the button produces no click and
      // clears the modality before the next assistive click.
      fireEvent.pointerDown(action);
      fireEvent.pointerUp(window);
      fireEvent.click(action, { detail: 1 });
      expect(onToggleAFK).toHaveBeenLastCalledWith(true);

      // A touch tap can dispatch its click in a later task than pointerup;
      // the pointer modality survives that delay.
      fireEvent.pointerDown(action);
      fireEvent.pointerUp(action);
      vi.advanceTimersByTime(400);
      fireEvent.click(action, { detail: 0 });
      expect(onToggleAFK).toHaveBeenLastCalledWith(false);

      // A long press still counts as pointer activation even when the press
      // itself outlasts the click-delay window.
      fireEvent.pointerDown(action);
      vi.advanceTimersByTime(5000);
      fireEvent.pointerUp(action);
      fireEvent.click(action, { detail: 0 });
      expect(onToggleAFK).toHaveBeenLastCalledWith(false);

      // A click that never arrives expires after the TTL so a later assistive
      // activation is not treated as a pointer press.
      fireEvent.pointerDown(action);
      fireEvent.pointerUp(action);
      vi.advanceTimersByTime(2000);
      fireEvent.click(action, { detail: 1 });
      expect(onToggleAFK).toHaveBeenLastCalledWith(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the revealed vote card once results are revealed', () => {
    render(<UserStatus {...baseProps} reveal={true} />);

    expect(screen.queryByRole('img', { name: 'Voted' })).toBeNull();
    expect(screen.getAllByText('5').length).toBeGreaterThan(0);
  });
});
