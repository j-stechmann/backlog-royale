import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CardSurface } from './CardSurface';

describe('CardSurface', () => {
  const classTokens = (el: Element) => Array.from(el.classList);

  it('renders corner values and the center value', () => {
    render(<CardSurface value="5" textClassName="text-blue-600" />);
    expect(screen.getAllByText('5')).toHaveLength(3);
  });

  it('positions the corner values in opposite corners', () => {
    const { container } = render(<CardSurface value="5" textClassName="text-blue-600" />);
    const topLeft = container.querySelector<HTMLElement>('[data-corner="top-left"]')!;
    const bottomRight = container.querySelector<HTMLElement>('[data-corner="bottom-right"]')!;
    expect(classTokens(topLeft)).toEqual(expect.arrayContaining(['top-2', 'left-2']));
    expect(classTokens(bottomRight)).toEqual(expect.arrayContaining(['bottom-2', 'right-2']));
  });

  // jsdom cannot compute Tailwind styles, so assert the shared rotation utility
  // (defined in index.css with an explicit `transform`, not `rotate-180`, for #218).
  it('applies the shared rotation utility to the bottom-right corner', () => {
    const { container } = render(<CardSurface value="5" textClassName="text-blue-600" />);
    const bottomRight = container.querySelector<HTMLElement>('[data-corner="bottom-right"]')!;
    expect(classTokens(bottomRight)).toContain('card-corner-rotated');
  });
});
