import React, { useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Menu, X } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import {
  AfkToggle,
  ConnectionStatus,
  DealerToggle,
  HelpButton,
  InviteButton,
  SkipTourButton,
} from './HeaderControls';
import type { TourOptions } from './HeaderControls';
import { focusStateClasses } from '../utils/focusState';
import { DESKTOP_MEDIA_QUERY } from '../constants';
import type { ThemeMode } from '../hooks/useTheme';

interface MobileNavProps {
  ready?: boolean;
  connectionError?: string | null;
  isAFK: boolean;
  isDealer: boolean;
  onToggleAFK: () => void;
  onToggleRole: () => void;
  onOpenTutorial?: (opener?: HTMLElement) => void;
  onCopyLink: () => void;
  disabled?: boolean;
  theme?: ThemeMode;
  onSetTheme?: (mode: ThemeMode) => void;
  desktopControlsRef?: React.RefObject<HTMLDivElement | null>;
  tour?: TourOptions;
  testIdPrefix?: string;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  ready = false,
  connectionError,
  isAFK,
  isDealer,
  onToggleAFK,
  onToggleRole,
  onOpenTutorial,
  onCopyLink,
  disabled = false,
  theme,
  onSetTheme,
  desktopControlsRef,
  tour,
  testIdPrefix = '',
}) => {
  const [open, setOpen] = useState(false);
  const closedByViewportRef = useRef(false);
  const menuFocusState =
    tour?.afkFocusState === 'active' || tour?.dealerFocusState === 'active'
      ? 'active'
      : tour?.afkFocusState === 'complete' ||
          tour?.dealerFocusState === 'complete'
        ? 'complete'
        : undefined;

  // The drawer only exists below `lg`; if the viewport grows while it is open
  // (e.g. rotating a tablet), close it so its portal and scroll lock do not
  // linger over the desktop toolbar.
  useEffect(() => {
    if (!open) return;
    if (typeof window.matchMedia !== 'function') return;
    const desktop = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        closedByViewportRef.current = true;
        setOpen(false);
      }
    };
    if (typeof desktop.addEventListener === 'function') {
      desktop.addEventListener('change', onChange);
      return () => desktop.removeEventListener('change', onChange);
    }
    desktop.addListener(onChange);
    return () => desktop.removeListener(onChange);
  }, [open]);

  const runAndClose =
    <TArgs extends unknown[]>(action: (...args: TArgs) => void) =>
    (...args: TArgs) => {
      setOpen(false);
      action(...args);
    };

  const runAndCloseWith = <T,>(action: (value: T) => void) => (value: T) => {
    setOpen(false);
    action(value);
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          data-testid={`${testIdPrefix}header-menu-toggle`}
          aria-label="Menu"
          className={`flex items-center justify-center h-9 w-9 rounded-xl bg-surface text-mid-text border border-line hover:border-accent hover:text-accent-text transition-all active:scale-95 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text ${focusStateClasses(menuFocusState)}`}
        >
          <Menu size={20} aria-hidden="true" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay
          data-testid={`${testIdPrefix}menu-overlay`}
          className="drawer-overlay fixed inset-0 z-[60] bg-black/50"
        />
        <Dialog.Content
          className="drawer-panel fixed right-0 top-0 z-[70] flex h-dvh w-[min(20rem,85vw)] flex-col bg-surface text-content shadow-2xl border-l border-line pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]"
          onCloseAutoFocus={(event) => {
            // At desktop width the burger trigger is hidden, so Radix's default
            // focus restoration would target a non-focusable element. Only the
            // viewport-change close needs to redirect focus to the desktop toolbar.
            if (!closedByViewportRef.current) return;
            closedByViewportRef.current = false;
            event.preventDefault();
            const toolbar = desktopControlsRef?.current;
            const target =
              toolbar?.querySelector<HTMLElement>('button:not([disabled])') ?? toolbar;
            target?.focus({ preventScroll: true });
          }}
        >
          <div className="flex items-center justify-between h-16 px-4 border-b border-line shrink-0">
            <Dialog.Title className="text-base font-bold text-content">
              Menu
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close menu"
                className="flex items-center justify-center h-9 w-9 rounded-xl bg-surface text-mid-text border border-line hover:border-accent hover:text-accent-text transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">
            {tour ? 'Tour controls and settings' : 'Room controls and settings'}
          </Dialog.Description>

          <div className="flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col gap-5">
            <section aria-labelledby="mobile-game-heading" className="flex flex-col gap-2">
              <h3 id="mobile-game-heading" className="text-xs font-bold uppercase tracking-wide text-muted">
                Game
              </h3>
              <AfkToggle
                isAFK={isAFK}
                onClick={runAndClose(onToggleAFK)}
                disabled={disabled || !!tour?.afkDisabled}
                fullWidth
                focusState={tour?.afkFocusState}
                testIdPrefix={testIdPrefix}
              />
              <DealerToggle
                isDealer={isDealer}
                onClick={runAndClose(onToggleRole)}
                disabled={disabled || !!tour?.dealerDisabled}
                fullWidth
                focusState={tour?.dealerFocusState}
                testIdPrefix={testIdPrefix}
              />
            </section>

            {tour ? (
              <section aria-labelledby="mobile-tour-heading" className="flex flex-col gap-2">
                <h3 id="mobile-tour-heading" className="text-xs font-bold uppercase tracking-wide text-muted">
                  Tour
                </h3>
                <SkipTourButton
                  onClick={runAndClose(tour.onSkip)}
                  label={tour.skipLabel}
                  fullWidth
                  testId={`${testIdPrefix}skip-tour-menu`}
                />
              </section>
            ) : (
              <>
                <section aria-labelledby="mobile-status-heading" className="flex flex-col gap-2">
                  <h3 id="mobile-status-heading" className="text-xs font-bold uppercase tracking-wide text-muted">
                    Status
                  </h3>
                  <ConnectionStatus
                    ready={ready}
                    connectionError={connectionError}
                    className="self-start"
                  />
                </section>

                {theme && onSetTheme && (
                  <section aria-labelledby="mobile-appearance-heading" className="flex flex-col gap-2">
                    <h3 id="mobile-appearance-heading" className="text-xs font-bold uppercase tracking-wide text-muted">
                      Appearance
                    </h3>
                    <ThemeToggle
                      theme={theme}
                      onSetTheme={runAndCloseWith(onSetTheme)}
                      iconSize={16}
                      className="self-start"
                    />
                  </section>
                )}

                <section aria-labelledby="mobile-room-heading" className="flex flex-col gap-2">
                  <h3 id="mobile-room-heading" className="text-xs font-bold uppercase tracking-wide text-muted">
                    Room
                  </h3>
                  <InviteButton
                    onClick={runAndClose(onCopyLink)}
                    fullWidth
                    testId={`${testIdPrefix}share-link-menu`}
                  />
                </section>

                {onOpenTutorial && (
                  <section aria-labelledby="mobile-help-heading" className="flex flex-col gap-2">
                    <h3 id="mobile-help-heading" className="text-xs font-bold uppercase tracking-wide text-muted">
                      Help
                    </h3>
                    <HelpButton
                      onClick={runAndClose(onOpenTutorial)}
                      fullWidth
                      testId={`${testIdPrefix}help-menu`}
                    />
                  </section>
                )}
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
