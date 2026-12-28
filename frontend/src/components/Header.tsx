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
} from './HeaderControls';
import type { ThemeMode } from '../hooks/useTheme';

interface HeaderProps {
  roomID: string;
  ready: boolean;
  connectionError?: string | null;
  isAFK: boolean;
  isDealer: boolean;
  onToggleAFK: () => void;
  onToggleRole: () => void;
  onOpenTutorial: () => void;
  disabled?: boolean;
  theme: ThemeMode;
  onSetTheme: (mode: ThemeMode) => void;
}

export const Header: React.FC<HeaderProps> = ({
  roomID,
  ready,
  connectionError,
  isAFK,
  isDealer,
  onToggleAFK,
  onToggleRole,
  onOpenTutorial,
  disabled = false,
  theme,
  onSetTheme,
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
                data-testid="room-id"
                className="text-muted font-medium truncate min-w-0"
              >
                {roomID}
              </span>
            </div>
          </div>

          <div
            ref={desktopControlsRef}
            tabIndex={-1}
            data-testid="desktop-controls"
            className="hidden sm:flex items-center gap-2 shrink-0 outline-none"
          >
            <AfkToggle isAFK={isAFK} onClick={onToggleAFK} disabled={disabled} />
            <DealerToggle isDealer={isDealer} onClick={onToggleRole} disabled={disabled} />
            <ConnectionStatus ready={ready} connectionError={connectionError} />
            <ThemeToggle theme={theme} onSetTheme={onSetTheme} iconSize={16} className="h-9" />
            <HelpButton onClick={onOpenTutorial} />
            <InviteButton onClick={copyLink} />
          </div>

          <div className="sm:hidden shrink-0">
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
            />
          </div>
        </div>
      </div>
    </header>
  );
};
