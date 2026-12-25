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
    expect(text).toContain('Choose a number of points for the given story.');
    expect(text).toContain(
      "If you're unable to give an estimate due to a lack of information, select ?."
    );
    expect(text).toContain(
      'If you wish to abstain from voting for any reason, select abstain.'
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

  it('keeps the tooltip below a trigger near the top edge', () => {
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
    expect(layer.style.top).toBe('32px');
    expect(layer.style.left).toBe('266px');
  });
});
