import React, { useRef } from 'react';
import { Logo } from './Logo';
import { toast } from 'sonner';
import { ThemeToggle } from './ThemeToggle';
import { MobileNav } from './MobileNav';
import {
  AfkToggle,
  ConnectionStatus,
  DealerToggle,
  HelpButton,
  InviteButton,
  SkipTourButton,
} from './HeaderControls';
import type { TourOptions } from './HeaderControls';
import type { ThemeMode } from '../hooks/useTheme';

interface HeaderProps {
  roomID: string;
  roomTestId?: string;
  /** Prefixes the control test IDs so a second header (e.g. the tour) cannot collide with the live one. */
  testIdPrefix?: string;
  ready?: boolean;
  connectionError?: string | null;
  isAFK: boolean;
  isDealer: boolean;
  onToggleAFK: () => void;
  onToggleRole: () => void;
  onOpenTutorial?: (opener?: HTMLElement) => void;
  disabled?: boolean;
  theme?: ThemeMode;
  onSetTheme?: (mode: ThemeMode) => void;
  tour?: TourOptions;
}

export const Header: React.FC<HeaderProps> = ({
  roomID,
  roomTestId = 'room-id',
  testIdPrefix = '',
  ready = false,
  connectionError,
  isAFK,
  isDealer,
  onToggleAFK,
  onToggleRole,
  onOpenTutorial,
  disabled = false,
  theme,
  onSetTheme,
  tour,
}) => {
  const desktopControlsRef = useRef<HTMLDivElement>(null);

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Room link copied!');
  };

  return (
    <header className="bg-surface border-b border-line sticky top-[env(safe-area-inset-top)] z-10 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <Logo size={28} />
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-xl font-bold text-content whitespace-nowrap">
                Backlog Royale
              </h1>
              <span className="text-line hidden sm:inline">|</span>
              <span
                data-testid={roomTestId}
                className="text-muted font-medium truncate min-w-0"
              >
                {roomID}
              </span>
            </div>
          </div>

          <div
            ref={desktopControlsRef}
            tabIndex={-1}
            data-testid={`${testIdPrefix}desktop-controls`}
            className="hidden lg:flex items-center gap-2 shrink-0 outline-none"
          >
            <AfkToggle
              isAFK={isAFK}
              onClick={onToggleAFK}
              disabled={disabled || !!tour?.afkDisabled}
              focusState={tour?.afkFocusState}
              testIdPrefix={testIdPrefix}
            />
            <DealerToggle
              isDealer={isDealer}
              onClick={onToggleRole}
              disabled={disabled || !!tour?.dealerDisabled}
              focusState={tour?.dealerFocusState}
              testIdPrefix={testIdPrefix}
            />
            {tour ? (
              <SkipTourButton
                onClick={tour.onSkip}
                label={tour.skipLabel}
                testId={`${testIdPrefix}skip-tour`}
              />
            ) : (
              <>
                <ConnectionStatus ready={ready} connectionError={connectionError} />
                {theme && onSetTheme && (
                  <ThemeToggle theme={theme} onSetTheme={onSetTheme} iconSize={16} className="h-9" />
                )}
                {onOpenTutorial && (
                  <HelpButton
                    onClick={onOpenTutorial}
                    testId={`${testIdPrefix}open-tutorial`}
                  />
                )}
                <InviteButton
                  onClick={copyLink}
                  testId={`${testIdPrefix}share-link`}
                />
              </>
            )}
          </div>

          <div className="lg:hidden shrink-0">
            <MobileNav
              ready={ready}
              connectionError={connectionError}
              isAFK={isAFK}
              isDealer={isDealer}
              onToggleAFK={onToggleAFK}
              onToggleRole={onToggleRole}
              onOpenTutorial={onOpenTutorial}
              onCopyLink={copyLink}
              disabled={disabled}
              theme={theme}
              onSetTheme={onSetTheme}
              desktopControlsRef={desktopControlsRef}
              tour={tour}
              testIdPrefix={testIdPrefix}
            />
          </div>
        </div>
      </div>
    </header>
  );
};
