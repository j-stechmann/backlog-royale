import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { OnboardingTutorial } from './OnboardingTutorial';

describe('OnboardingTutorial', () => {
  it('renders nothing while closed', () => {
    render(<OnboardingTutorial open={false} onClose={vi.fn()} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('starts on the first step', () => {
    render(<OnboardingTutorial open onClose={vi.fn()} />);
    expect(screen.getByRole('dialog', { name: 'Welcome to Backlog Royale' })).toBeDefined();
    expect(screen.getByText('Step 1 of 6')).toBeDefined();
    expect(screen.getByText('Pick your estimate')).toBeDefined();
    expect((screen.getByRole('button', { name: 'Back' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('walks forward and back through the steps', () => {
    render(<OnboardingTutorial open onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Step 2 of 6')).toBeDefined();
    expect(screen.getByText('Reveal the votes')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('Step 1 of 6')).toBeDefined();
  });

  it('finishes on the last step', () => {
    const onClose = vi.fn();
    render(<OnboardingTutorial open onClose={onClose} />);
    for (let i = 0; i < 5; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    }
    expect(screen.getByText('Step 6 of 6')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Start voting' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('can be skipped', () => {
    const onClose = vi.fn();
    render(<OnboardingTutorial open onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Skip tutorial' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('restarts at the first step when reopened', () => {
    const onClose = vi.fn();
    const { rerender } = render(<OnboardingTutorial open onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Step 2 of 6')).toBeDefined();

    rerender(<OnboardingTutorial open={false} onClose={onClose} />);
    rerender(<OnboardingTutorial open onClose={onClose} />);
    expect(screen.getByText('Step 1 of 6')).toBeDefined();
  });
});
