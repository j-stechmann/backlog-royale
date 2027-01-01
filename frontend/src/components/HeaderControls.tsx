import React from 'react';
import { Share2, Coffee, HandHelping, CircleHelp, X } from 'lucide-react';
import { focusStateClasses } from '../utils/focusState';
import type { FocusState } from '../utils/focusState';

interface ConnectionStatusProps {
  ready: boolean;
  connectionError?: string | null;
  className?: string;
}

/** Reuses the shared header/menu controls for the guided tutorial's practice table. */
export interface TourOptions {
  onSkip: () => void;
  skipLabel?: string;
  afkFocusState?: FocusState;
  dealerFocusState?: FocusState;
  /** Locks a role toggle when the current lesson needs that role fixed. */
  afkDisabled?: boolean;
  dealerDisabled?: boolean;
}

const livePillClasses = (ready: boolean, failed: boolean) =>
  `flex items-center h-9 px-3 rounded-lg text-xs font-bold transition-colors ${
    ready
      ? 'bg-accent-soft border border-accent/30 text-accent-strong'
      : failed
        ? 'bg-danger-soft text-danger-strong border border-danger/30'
        : 'bg-danger text-white'
  }`;

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
  ready,
  connectionError,
  className,
}) => (
  <div
    role="status"
    data-testid="connection-status"
    className={`${livePillClasses(ready, !!connectionError)} ${className ?? ''}`}
  >
    <div
      aria-hidden="true"
      className={`w-2 h-2 rounded-full mr-2 ${
        ready ? 'bg-ok animate-pulse' : connectionError ? 'bg-danger-strong' : 'bg-white'
      }`}
    />
    <span>{ready ? 'Live' : connectionError ?? 'Reconnecting...'}</span>
  </div>
);

interface ControlButtonProps {
  testId: string;
  icon: React.ReactNode;
  label: string;
  title: string;
  onClick: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  pressed?: boolean;
  tone?: 'accent' | 'warn';
  fullWidth?: boolean;
  iconOnly?: boolean;
  /** Tutorial-only cue around this exact control while a lesson points at it. */
  focusState?: FocusState;
}

const controlButtonClasses = ({
  pressed,
  tone,
  fullWidth,
  iconOnly,
  focusState,
}: Pick<
  ControlButtonProps,
  'pressed' | 'tone' | 'fullWidth' | 'iconOnly' | 'focusState'
>) =>
  [
    'flex items-center gap-2 h-9 rounded-xl text-sm font-bold border transition-all active:scale-95',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text',
    iconOnly ? 'justify-center w-9 px-0 shadow-sm' : 'px-4',
    fullWidth ? 'w-full justify-start' : '',
    pressed
      ? tone === 'warn'
        ? 'bg-warn-soft text-warn-strong border-warn/30 hover:bg-warn-strong hover:text-content-inverse'
        : 'bg-accent-soft text-accent-strong border-accent/30 hover:bg-accent-strong hover:text-content-inverse'
      : 'bg-surface text-mid-text border-line hover:border-accent hover:text-accent-text',
    !iconOnly && !pressed ? 'shadow-sm' : '',
    focusStateClasses(focusState),
  ]
    .filter(Boolean)
    .join(' ');

const ControlButton: React.FC<ControlButtonProps> = ({
  testId,
  icon,
  label,
  title,
  onClick,
  disabled = false,
  pressed,
  tone = 'accent',
  fullWidth = false,
  iconOnly = false,
  focusState,
}) => (
  <button
    type="button"
    data-testid={testId}
    aria-pressed={pressed}
    aria-label={iconOnly ? label : undefined}
    disabled={disabled}
    onClick={onClick}
    title={title}
    className={controlButtonClasses({ pressed, tone, fullWidth, iconOnly, focusState })}
  >
    {icon}
    {!iconOnly && <span>{label}</span>}
  </button>
);

interface ToggleProps {
  onClick: () => void;
  disabled?: boolean;
  fullWidth?: boolean;
  focusState?: FocusState;
  testIdPrefix?: string;
}

export const AfkToggle: React.FC<
  ToggleProps & { isAFK: boolean }
> = ({ isAFK, onClick, disabled, fullWidth, focusState, testIdPrefix = '' }) => (
  <ControlButton
    testId={`${testIdPrefix}toggle-afk`}
    icon={<Coffee size={16} />}
    label={isAFK ? 'AFK' : 'Go AFK'}
    title={isAFK ? 'Return to Game' : 'Go AFK'}
    pressed={isAFK}
    onClick={onClick}
    disabled={disabled}
    fullWidth={fullWidth}
    focusState={focusState}
  />
);

export const DealerToggle: React.FC<
  ToggleProps & { isDealer: boolean }
> = ({ isDealer, onClick, disabled, fullWidth, focusState, testIdPrefix = '' }) => (
  <ControlButton
    testId={`${testIdPrefix}toggle-dealer`}
    icon={<HandHelping size={16} />}
    label={isDealer ? 'Dealer' : 'Become Dealer'}
    title={isDealer ? 'Switch to Player' : 'Become Dealer'}
    pressed={isDealer}
    tone="warn"
    onClick={onClick}
    disabled={disabled}
    fullWidth={fullWidth}
    focusState={focusState}
  />
);

export const InviteButton: React.FC<{
  onClick: () => void;
  fullWidth?: boolean;
  testId?: string;
}> = ({ onClick, fullWidth = false, testId = 'share-link' }) => (
  <ControlButton
    testId={testId}
    icon={<Share2 size={16} />}
    label="Copy invite link"
    title="Copy invite link"
    onClick={onClick}
    fullWidth={fullWidth}
    iconOnly={!fullWidth}
  />
);

export const HelpButton: React.FC<{
  onClick: (opener?: HTMLElement) => void;
  fullWidth?: boolean;
  testId?: string;
}> = ({ onClick, fullWidth = false, testId = 'open-tutorial' }) => (
  <ControlButton
    testId={testId}
    icon={<CircleHelp size={16} />}
    label="How to play"
    title="How to play"
    onClick={(event) => onClick(event.currentTarget)}
    fullWidth={fullWidth}
    iconOnly={!fullWidth}
  />
);

export const SkipTourButton: React.FC<{
  onClick: () => void;
  label?: string;
  fullWidth?: boolean;
  testId?: string;
}> = ({ onClick, label = 'Skip tour', fullWidth = false, testId = 'skip-tour' }) => (
  <ControlButton
    testId={testId}
    icon={<X size={16} />}
    label={label}
    title={label}
    onClick={onClick}
    fullWidth={fullWidth}
  />
);
