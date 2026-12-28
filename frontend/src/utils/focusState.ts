export type FocusState = 'active' | 'complete';

export const focusStateClasses = (focusState?: FocusState) => {
  if (focusState === 'active') return 'tutorial-attention';
  if (focusState === 'complete') {
    return 'outline outline-2 outline-offset-4 outline-ok';
  }
  return '';
};
