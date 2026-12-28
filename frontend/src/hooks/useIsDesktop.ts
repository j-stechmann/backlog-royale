import { useEffect, useState } from 'react';
import { DESKTOP_MEDIA_QUERY } from '../constants';

const readIsDesktop = () =>
  typeof window.matchMedia === 'function'
    ? window.matchMedia(DESKTOP_MEDIA_QUERY).matches
    : true;

// Tracks the same `sm` breakpoint as the CSS header/menu split so components
// can move a single DOM node between desktop and mobile layouts without
// rendering duplicate controls or duplicate landmarks.
export const useIsDesktop = () => {
  const [isDesktop, setIsDesktop] = useState(readIsDesktop);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const desktop = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    if (typeof desktop.addEventListener === 'function') {
      desktop.addEventListener('change', onChange);
      return () => desktop.removeEventListener('change', onChange);
    }
    desktop.addListener(onChange);
    return () => desktop.removeListener(onChange);
  }, []);

  return isDesktop;
};
