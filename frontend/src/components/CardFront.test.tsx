import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CardFront } from './CardFront';
import { getTheme } from '../utils/theme';

describe('CardFront', () => {
  const classTokens = (el: Element) => Array.from(el.classList);

  it('renders the center value and both corner crowns in one SVG', () => {
    const { container } = render(<CardFront value="5" theme={getTheme('5')} />);

    expect(screen.getAllByText('5')).toHaveLength(1);
    expect(container.querySelectorAll('svg')).toHaveLength(1);
    const crowns = container.querySelectorAll('svg g');
    expect(crowns).toHaveLength(2);
    expect(crowns[1].getAttribute('transform')).toContain('rotate(180)');
  });

  it('applies the value theme fill and stroke classes', () => {
    const { container } = render(<CardFront value="5" theme={getTheme('5')} />);
    const card = container.querySelector('rect')!;
    expect(classTokens(card)).toEqual(
      expect.arrayContaining(['fill-blue-50', 'dark:fill-blue-900', 'stroke-blue-200', 'dark:stroke-blue-700']),
    );
  });

  it('uses neutral surface chrome, muted crowns, and the value hover stroke when unselected', () => {
    const { container } = render(
      <CardFront value="5" theme={getTheme('5')} variant="neutral" />,
    );
    const card = container.querySelector('rect')!;
    expect(classTokens(card)).toEqual(
      expect.arrayContaining([
        'fill-surface',
        'stroke-line',
        'group-hover:stroke-blue-400',
        'dark:group-hover:stroke-blue-500',
      ]),
    );
    expect(classTokens(container.firstElementChild!)).toContain('text-content-soft');
    expect(classTokens(container.firstElementChild!)).not.toContain('text-blue-600');
    expect(classTokens(screen.getByText('5').parentElement!)).toContain('text-blue-600');
    for (const crown of container.querySelectorAll('svg g')) {
      expect(classTokens(crown)).toContain('opacity-70');
      expect(crown.querySelector('path')!.getAttribute('stroke')).toBe('var(--muted)');
    }
  });

  it('keeps the value color on the center number for unselected cards', () => {
    render(<CardFront value="8" theme={getTheme('8')} variant="neutral" />);
    const value = screen.getByText('8');
    expect(classTokens(value)).toEqual(expect.arrayContaining(['font-black']));
    expect(classTokens(value.parentElement!)).toContain('text-blue-600');
    expect(classTokens(value.parentElement!.parentElement!)).toContain('text-content-soft');
  });

  it('uses smaller center sizing for mini cards', () => {
    render(<CardFront value="5" theme={getTheme('5')} size="mini" />);
    expect(classTokens(screen.getByText('5'))).toEqual(expect.arrayContaining(['text-lg', 'font-black']));
  });
});
