import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CardGuide } from './CardGuide';

const tooltipText = () =>
  (screen.getByRole('tooltip').textContent ?? '').replace(/\s+/g, ' ').trim();

const rect = (top: number, left: number, width: number, height: number) =>
  ({
    top,
    left,
    width,
    height,
    bottom: top + height,
    right: left + width,
    x: left,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

describe('CardGuide', () => {
  it('is closed initially', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    expect(trigger.hasAttribute('aria-expanded')).toBe(false);
    expect(trigger.hasAttribute('aria-controls')).toBe(false);
    expect(trigger.hasAttribute('aria-describedby')).toBe(false);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('opens on hover with the card explanations and closes on leave', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    fireEvent.pointerOver(trigger, { pointerType: 'mouse' });

    const tooltip = screen.getByRole('tooltip');
    expect(trigger.getAttribute('aria-describedby')).toBe(tooltip.id);
    const text = tooltipText();
    expect(text).toContain(
      '- Choose your estimated amount of story points by clicking a number.'
    );
    expect(text).toContain(
      '- if you wish to ask a question or think something should be explained, choose ?.'
    );
    expect(text).toContain('- if you wish to abstain from voting, choose ⊘.');
    expect(text).toContain(
      '- you may change your vote until the results are revealed.'
    );

    fireEvent.pointerOut(trigger, { pointerType: 'mouse' });
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('opens on keyboard focus and closes on blur', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    fireEvent.focus(trigger);
    expect(screen.getByRole('tooltip')).toBeDefined();

    fireEvent.blur(trigger);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('stays open when the pointer moves onto the tooltip and closes when it leaves', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    fireEvent.pointerOver(trigger, { pointerType: 'mouse' });
    const layer = document.querySelector('[data-tooltip-layer]');
    expect(layer).not.toBeNull();

    fireEvent.pointerOut(trigger, { pointerType: 'mouse', relatedTarget: layer });
    fireEvent.pointerOver(layer!, { pointerType: 'mouse' });
    expect(screen.getByRole('tooltip')).toBeDefined();

    fireEvent.pointerOut(layer!, { pointerType: 'mouse', relatedTarget: document.body });
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('stays open on pointer leave while the trigger keeps focus', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    fireEvent.focus(trigger);
    fireEvent.pointerOver(trigger, { pointerType: 'mouse' });
    fireEvent.pointerOut(trigger, { pointerType: 'mouse' });
    expect(screen.getByRole('tooltip')).toBeDefined();
  });

  it('closes on blur even after a pinning click', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    fireEvent.focus(trigger);
    fireEvent.click(trigger);
    expect(screen.getByRole('tooltip')).toBeDefined();

    fireEvent.blur(trigger);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('toggles on click so touch users can open and close it', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    fireEvent.click(trigger);
    expect(screen.getByRole('tooltip')).toBeDefined();

    fireEvent.click(trigger);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('stays open after a pinning click and closes on a second click', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    fireEvent.pointerOver(trigger, { pointerType: 'mouse' });
    fireEvent.click(trigger);
    fireEvent.pointerOut(trigger, { pointerType: 'mouse' });
    expect(screen.getByRole('tooltip')).toBeDefined();

    fireEvent.click(trigger);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('closes on a second click even while the pointer is still over the trigger', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    fireEvent.pointerOver(trigger, { pointerType: 'mouse' });
    // A mouse click also focuses the button before the click event fires.
    fireEvent.focus(trigger);
    fireEvent.click(trigger);
    expect(screen.getByRole('tooltip')).toBeDefined();

    fireEvent.click(trigger);
    expect(screen.queryByRole('tooltip')).toBeNull();

    fireEvent.pointerOut(trigger, { pointerType: 'mouse' });
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('closes on Escape and on a pointer press outside', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();

    fireEvent.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('stays open on a pointer press inside the tooltip', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    fireEvent.click(trigger);
    const tooltip = screen.getByRole('tooltip');
    fireEvent.pointerDown(tooltip);
    expect(screen.getByRole('tooltip')).toBeDefined();
  });

  it('repositions on scroll and closes when the trigger scrolls out of view', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    fireEvent.click(trigger);
    const layer = document.querySelector('[data-tooltip-layer]') as HTMLElement;
    const contentWrapper = layer.firstElementChild as HTMLElement;

    let anchorRect = rect(200, 400, 20, 20);
    vi.spyOn(trigger, 'getBoundingClientRect').mockImplementation(() => anchorRect);
    vi.spyOn(contentWrapper, 'getBoundingClientRect').mockReturnValue(
      rect(0, 0, 288, 100)
    );

    fireEvent.scroll(window);
    expect(layer.style.top).toBe('92px');
    expect(layer.style.left).toBe('266px');

    anchorRect = rect(-50, 400, 20, 20);
    fireEvent.scroll(window);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('keeps the tooltip below a trigger near the top edge with a contiguous hover bridge', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    fireEvent.click(trigger);
    const layer = document.querySelector('[data-tooltip-layer]') as HTMLElement;
    const contentWrapper = layer.firstElementChild as HTMLElement;

    vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(rect(0, 400, 20, 20));
    vi.spyOn(contentWrapper, 'getBoundingClientRect').mockReturnValue(
      rect(0, 0, 288, 100)
    );

    fireEvent.scroll(window);
    // The layer starts at the anchor's bottom edge (20px), then pads 12px down
    // to clear the 32px top gutter. The bridge spans the full gap to the content.
    expect(layer.style.top).toBe('20px');
    expect(layer.style.paddingTop).toBe('12px');
    expect(layer.style.left).toBe('266px');
  });

  it('places the tooltip directly above a trigger near the bottom edge', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    fireEvent.click(trigger);
    const layer = document.querySelector('[data-tooltip-layer]') as HTMLElement;
    const contentWrapper = layer.firstElementChild as HTMLElement;

    // jsdom's default viewport is 1024x768, so the bottom gutter is 32px.
    // The anchor is within 24px of the bottom edge (above the gutter would fail
    // a bottom-edge check), but the 100px tooltip still fits above it.
    vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(rect(750, 400, 20, 18));
    vi.spyOn(contentWrapper, 'getBoundingClientRect').mockReturnValue(
      rect(0, 0, 288, 100)
    );

    fireEvent.scroll(window);
    expect(layer.style.top).toBe('642px');
    expect(layer.style.left).toBe('266px');
    expect(contentWrapper.style.maxHeight).toBe('');
  });

  it('clamps the tooltip height instead of covering the trigger on short viewports', () => {
    const innerWidth = window.innerWidth;
    const innerHeight = window.innerHeight;
    Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 360, configurable: true });

    try {
      render(<CardGuide />);

      const trigger = screen.getByRole('button', { name: 'Card guide' });
      fireEvent.click(trigger);
      const layer = document.querySelector('[data-tooltip-layer]') as HTMLElement;
      const contentWrapper = layer.firstElementChild as HTMLElement;

      vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(
        rect(180, 100, 20, 20)
      );
      vi.spyOn(contentWrapper, 'getBoundingClientRect').mockReturnValue(
        rect(0, 0, 288, 190)
      );

      fireEvent.scroll(window);

      // Space above (156px) beats space below (136px): place above, clamped to the top gutter.
      expect(layer.style.top).toBe('16px');
      expect(contentWrapper.style.maxHeight).toBe('156px');
      expect(contentWrapper.style.overflowY).toBe('auto');
      // Content bottom stays above the trigger: 16 + 156 = 172 < anchor top 180.
      const contentTop = parseFloat(layer.style.top);
      const contentBottom = contentTop + parseFloat(contentWrapper.style.maxHeight);
      expect(contentBottom).toBeLessThanOrEqual(180 - 8);
    } finally {
      Object.defineProperty(window, 'innerWidth', { value: innerWidth, configurable: true });
      Object.defineProperty(window, 'innerHeight', { value: innerHeight, configurable: true });
    }
  });

  it('keeps the tooltip clear of safe-area insets', () => {
    const insets: Record<string, string> = {
      '--safe-area-inset-top': '24px',
      '--safe-area-inset-left': '44px',
      '--safe-area-inset-right': '0px',
      '--safe-area-inset-bottom': '0px',
    };
    const getComputedStyleSpy = vi
      .spyOn(window, 'getComputedStyle')
      .mockReturnValue({
        getPropertyValue: (name: string) => insets[name] ?? '',
      } as unknown as CSSStyleDeclaration);

    try {
      render(<CardGuide />);
      const trigger = screen.getByRole('button', { name: 'Card guide' });
      fireEvent.click(trigger);
      const layer = document.querySelector('[data-tooltip-layer]') as HTMLElement;
      const contentWrapper = layer.firstElementChild as HTMLElement;

      vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 20, 20));
      vi.spyOn(contentWrapper, 'getBoundingClientRect').mockReturnValue(
        rect(0, 0, 288, 100)
      );

      fireEvent.scroll(window);
      // jsdom viewport is 1024x768: 32px gutter + 44px left / 24px top insets.
      // The tooltip starts at the anchor bottom (20px) and pads 36px down to
      // clear the 56px top edge; it clamps to the 76px left edge.
      expect(layer.style.left).toBe('76px');
      expect(layer.style.top).toBe('20px');
      expect(layer.style.paddingTop).toBe('36px');
    } finally {
      getComputedStyleSpy.mockRestore();
    }
  });
});
