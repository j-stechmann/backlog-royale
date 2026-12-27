import { describe, it, expect, vi } from 'vitest';
import type { ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import { Card } from './Card';

describe('Card', () => {
  const renderCard = (props: Partial<ComponentProps<typeof Card>> = {}) =>
    render(<Card value="5" selected={false} onClick={vi.fn()} {...props} />);
  const classTokens = (el: Element) => Array.from(el.classList);

  it('keeps the hover lift on unselected cards', () => {
    renderCard();
    const card = screen.getByRole('button', { name: '5' });
    expect(classTokens(card)).toContain('hover:-translate-y-1');
  });

  it('lifts the selected card without a hover lift', () => {
    renderCard({ selected: true });
    const card = screen.getByRole('button', { name: '5' });
    expect(classTokens(card)).toContain('-translate-y-4');
    expect(classTokens(card)).not.toContain('hover:-translate-y-1');
  });
});
