import React from 'react';
import { Share2, Coffee, HandHelping } from 'lucide-react';

interface ConnectionStatusProps {
  ready: boolean;
  connectionError?: string | null;
  className?: string;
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
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  tone?: 'accent' | 'warn';
  fullWidth?: boolean;
  iconOnly?: boolean;
}

const controlButtonClasses = ({
  pressed,
  tone,
  fullWidth,
  iconOnly,
}: Pick<ControlButtonProps, 'pressed' | 'tone' | 'fullWidth' | 'iconOnly'>) =>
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
}) => (
  <button
    type="button"
    data-testid={testId}
    aria-pressed={pressed}
    aria-label={iconOnly ? label : undefined}
    disabled={disabled}
    onClick={onClick}
    title={title}
    className={controlButtonClasses({ pressed, tone, fullWidth, iconOnly })}
  >
    {icon}
    {!iconOnly && <span>{label}</span>}
  </button>
);

interface ToggleProps {
  onClick: () => void;
  disabled?: boolean;
  fullWidth?: boolean;
}

export const AfkToggle: React.FC<
  ToggleProps & { isAFK: boolean }
> = ({ isAFK, onClick, disabled, fullWidth }) => (
  <ControlButton
    testId="toggle-afk"
    icon={<Coffee size={16} />}
    label={isAFK ? 'AFK' : 'Go AFK'}
    title={isAFK ? 'Return to Game' : 'Go AFK'}
    pressed={isAFK}
    onClick={onClick}
    disabled={disabled}
    fullWidth={fullWidth}
  />
);

export const DealerToggle: React.FC<
  ToggleProps & { isDealer: boolean }
> = ({ isDealer, onClick, disabled, fullWidth }) => (
  <ControlButton
    testId="toggle-dealer"
    icon={<HandHelping size={16} />}
    label={isDealer ? 'Dealer' : 'Become Dealer'}
    title={isDealer ? 'Switch to Player' : 'Become Dealer'}
    pressed={isDealer}
    tone="warn"
    onClick={onClick}
    disabled={disabled}
    fullWidth={fullWidth}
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
