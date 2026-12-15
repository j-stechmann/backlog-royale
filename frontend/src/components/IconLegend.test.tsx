import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { IconLegend } from './IconLegend';
import { HELP_ENTRIES } from '../helpContent';

describe('IconLegend', () => {
  it('renders nothing while closed', () => {
    render(<IconLegend open={false} onClose={vi.fn()} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('lists every help entry', () => {
    render(<IconLegend open onClose={vi.fn()} />);
    expect(screen.getByRole('dialog', { name: 'Icon legend' })).toBeDefined();
    for (const entry of HELP_ENTRIES) {
      expect(screen.getByText(entry.name)).toBeDefined();
      expect(screen.getByText(entry.description)).toBeDefined();
    }
  });

  it('reports closing', () => {
    const onClose = vi.fn();
    render(<IconLegend open onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
