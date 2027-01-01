import { renderHook, act } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useTutorial } from './useTutorial';

describe('useTutorial', () => {
  it('starts with the tour closed and opens/closes on request', () => {
    const { result } = renderHook(() => useTutorial());
    expect(result.current.tutorialOpen).toBe(false);

    act(() => result.current.openTutorial());
    expect(result.current.tutorialOpen).toBe(true);

    act(() => result.current.closeTutorial());
    expect(result.current.tutorialOpen).toBe(false);
  });
});
