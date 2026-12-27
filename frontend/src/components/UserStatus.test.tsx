import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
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

  it('shows the revealed vote card once results are revealed', () => {
    render(<UserStatus {...baseProps} reveal={true} />);

    expect(screen.queryByRole('img', { name: 'Voted' })).toBeNull();
    expect(screen.getAllByText('5').length).toBeGreaterThan(0);
  });
});
