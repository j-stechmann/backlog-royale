import { describe, it, expect, vi } from 'vitest';
import type { ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import { Card } from './Card';

describe('Card', () => {
  const renderCard = (props: Partial<ComponentProps<typeof Card>> = {}) =>
    render(<Card value="5" selected={false} onClick={vi.fn()} {...props} />);

  it('keeps the hover lift so the card moves', () => {
    renderCard();
    const card = screen.getByRole('button', { name: '5' });
    expect(card.className).toContain('hover:-translate-y-1');
  });

  it('rotates the bottom-right marker without the transform utility chain', () => {
    renderCard();
    const card = screen.getByRole('button', { name: '5' });
    const markers = Array.from(card.children).filter(
      el => el.className.includes('absolute bottom-2 right-2')
    );
    expect(markers).toHaveLength(1);
    expect(markers[0].className).not.toContain('rotate-180');
    expect((markers[0] as HTMLElement).style.transform).toBe('rotate(180deg)');
  });
});
