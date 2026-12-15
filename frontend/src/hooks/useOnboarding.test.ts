import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useOnboarding } from './useOnboarding';

const STORAGE_KEY = 'backlog_royale_onboarding';

describe('useOnboarding', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts incomplete on a fresh browser', () => {
    const { result } = renderHook(() => useOnboarding());
    expect(result.current.completed).toBe(false);
  });

  it('starts completed when the tutorial was finished before', () => {
    localStorage.setItem(STORAGE_KEY, 'done');
    const { result } = renderHook(() => useOnboarding());
    expect(result.current.completed).toBe(true);
  });

  it('persists completion and flips the flag', () => {
    const { result } = renderHook(() => useOnboarding());

    act(() => {
      result.current.complete();
    });

    expect(result.current.completed).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY)).toBe('done');
  });

  it('ignores unrelated stored values', () => {
    localStorage.setItem(STORAGE_KEY, 'skipped');
    const { result } = renderHook(() => useOnboarding());
    expect(result.current.completed).toBe(false);
  });
});
