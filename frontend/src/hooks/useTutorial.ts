import { useCallback, useState } from 'react';

// The tour is purely opt-in: it never opens by itself, so there is no
// first-run flag to persist. Entry points call openTutorial().
export const useTutorial = () => {
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const openTutorial = useCallback(() => setTutorialOpen(true), []);
  const closeTutorial = useCallback(() => setTutorialOpen(false), []);

  return { tutorialOpen, openTutorial, closeTutorial };
};
