import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CardGuide } from './CardGuide';

const tooltipText = () =>
  (screen.getByRole('tooltip').textContent ?? '').replace(/\s+/g, ' ').trim();

describe('CardGuide', () => {
  it('is closed initially', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('opens on hover with the card explanations and closes on leave', () => {
    render(<CardGuide />);

    const trigger = screen.getByRole('button', { name: 'Card guide' });
    fireEvent.pointerOver(trigger, { pointerType: 'mouse' });

    const tooltip = screen.getByRole('tooltip');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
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
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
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
});
