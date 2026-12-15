import { useCallback, useState } from 'react';

const STORAGE_KEY = 'backlog_royale_onboarding';

function readCompleted(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'done';
  } catch {
    // localStorage unavailable (private mode) — show the tutorial again
    return false;
  }
}

export const useOnboarding = () => {
  const [completed, setCompleted] = useState(readCompleted);

  const complete = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, 'done');
    } catch {
      // localStorage unavailable — keep the in-memory state only
    }
    setCompleted(true);
  }, []);

  return { completed, complete };
};
