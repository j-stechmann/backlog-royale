import React, { useEffect, useRef } from 'react';
import { HandHelping, Coffee } from 'lucide-react';
import { getTheme } from '../utils/theme';
import { ROLES } from '../constants';
import type { Role } from '../constants';
import { CardBack } from './CardBack';
import { CardFront } from './CardFront';

// Touch browsers can dispatch the synthesized click noticeably after
// pointerup; keep the pointer modality alive long enough for that click.
const POINTER_CLICK_TTL_MS = 1000;

interface UserStatusProps {
  role: Role;
  hasVoted: boolean;
  vote?: string;
  reveal: boolean;
  isDealerAction: boolean;
  /** Keeps the dealer's AFK action visible (used by the guided practice table). */
  showDealerAction?: boolean;
  /** Tutorial-only pulsing cue on the dealer action. */
  actionFocus?: boolean;
  /** Accessible name for the dealer action, e.g. "Send Alex AFK". */
  dealerActionLabel?: string;
  disabled?: boolean;
  /** Passes true for keyboard activation so the caller can keep focus on the row. */
  onToggleAFK: (keyboardActivated?: boolean) => void;
}

export const UserStatus: React.FC<UserStatusProps> = ({
  role,
  hasVoted,
  vote,
  reveal,
  isDealerAction,
  showDealerAction = false,
  actionFocus = false,
  dealerActionLabel,
  disabled = false,
  onToggleAFK,
}) => {
  const renderStatus = () => {
    if (role === ROLES.DEALER) {
      return (
        <div className="w-10 aspect-[2/3] flex items-center justify-center text-warn">
          <HandHelping size={24} />
        </div>
      );
    }

    if (role === ROLES.AFK) {
      return (
        <div className="w-10 aspect-[2/3] flex items-center justify-center text-accent-text">
          <Coffee size={24} />
        </div>
      );
    }

    if (hasVoted) {
      if (reveal && vote) {
        const theme = getTheme(vote);
        return (
          <CardFront
            value={vote}
            theme={theme}
            size="mini"
            className="w-10 aspect-[2/3] rounded-md shadow-sm transition-all"
          />
        );
      }

      return (
        <div
          role="img"
          aria-label="Voted"
          title="Voted"
          className="w-10 aspect-[2/3] rounded-md shadow-lg shadow-accent/20 dark:shadow-black/30"
        >
          <CardBack className="w-full h-full" />
        </div>
      );
    }

    return (
      <div className="w-10 aspect-[2/3] border-2 border-dashed border-line rounded-md flex items-center justify-center">
        <div className="w-1.5 h-1.5 rounded-full bg-surface-3" />
      </div>
    );
  };

  const hasDealerAction = isDealerAction && role !== ROLES.AFK;
  // Track the last interaction modality rather than relying on click `detail`,
  // which assistive-tech or synthetic activations do not guarantee. A pointer
  // press marks the upcoming click as pointer-driven; any keyboard press (or
  // a click without a recent pointer press) keeps focus management on.
  // A touch tap can dispatch its synthesized click in a later task than
  // pointerup, so the pointer flag is not cleared on a 0ms timer; it is kept
  // until the click arrives (measured from release, so a long press still
  // counts), cleared immediately if the pointer is released outside the
  // button, and expires after a short window as a fallback.
  const pointerActivatedAtRef = useRef<number | null>(null);
  const removePointerReleaseListenersRef = useRef<(() => void) | null>(null);

  const clearPointerReleaseListeners = () => {
    removePointerReleaseListenersRef.current?.();
    removePointerReleaseListenersRef.current = null;
  };

  const resetPointerModality = () => {
    clearPointerReleaseListeners();
    pointerActivatedAtRef.current = null;
  };

  const wasPointerActivated = () => {
    const activatedAt = pointerActivatedAtRef.current;
    return (
      activatedAt !== null &&
      Date.now() - activatedAt <= POINTER_CLICK_TTL_MS
    );
  };

  useEffect(
    () => () => {
      removePointerReleaseListenersRef.current?.();
      removePointerReleaseListenersRef.current = null;
    },
    []
  );

  return (
    <div
      className={`relative group/status w-12 h-16 flex items-center justify-center ${
        hasDealerAction
          ? '[@media(hover:none)]:w-auto [@media(hover:none)]:gap-1.5 [@media(any-pointer:coarse)]:w-auto [@media(any-pointer:coarse)]:gap-1.5'
          : ''
      } ${role === ROLES.PLAYER && hasVoted && !reveal ? 'animate-bounce-subtle' : ''}`}
    >
      {hasDealerAction && (
        <button
          disabled={disabled}
          onPointerDown={(event) => {
            // Only a primary press can produce the click we classify; ignore
            // secondary presses (e.g. right-click) so they do not leave the
            // pointer modality armed for a later assistive activation.
            if (event.button !== 0) return;
            clearPointerReleaseListeners();
            pointerActivatedAtRef.current = Date.now();
            const button = event.currentTarget;
            // pointerup can land outside the button when the pointer is dragged
            // off before release, so listen on window. Releasing outside means
            // no click will follow on this button, so clear immediately; a
            // release over the button keeps the modality until its click.
            const handlePointerUp = (upEvent: PointerEvent) => {
              clearPointerReleaseListeners();
              const target = upEvent.target;
              if (!(target instanceof Node) || !button.contains(target)) {
                pointerActivatedAtRef.current = null;
                return;
              }
              // Start the click-delay window at release, not at press, so a
              // long press is still classified as pointer activation.
              pointerActivatedAtRef.current = Date.now();
            };
            const handlePointerCancel = () => resetPointerModality();
            window.addEventListener('pointerup', handlePointerUp);
            window.addEventListener('pointercancel', handlePointerCancel);
            removePointerReleaseListenersRef.current = () => {
              window.removeEventListener('pointerup', handlePointerUp);
              window.removeEventListener('pointercancel', handlePointerCancel);
            };
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              resetPointerModality();
            }
          }}
          onClick={(e) => {
            e.stopPropagation();
            const pointerActivated = wasPointerActivated();
            resetPointerModality();
            onToggleAFK(!pointerActivated);
          }}
          className={`absolute inset-x-1 inset-y-1 z-10 bg-surface flex items-center justify-center text-accent-text rounded-lg transition-opacity border-2 border-accent-soft shadow-md cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text ${
            showDealerAction
              ? 'opacity-100'
              : 'opacity-0 group-hover/status:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 [@media(any-pointer:coarse)]:opacity-100'
          } [@media(hover:none)]:static [@media(hover:none)]:order-last [@media(hover:none)]:h-10 [@media(hover:none)]:w-10 [@media(hover:none)]:shrink-0 [@media(any-pointer:coarse)]:static [@media(any-pointer:coarse)]:order-last [@media(any-pointer:coarse)]:h-10 [@media(any-pointer:coarse)]:w-10 [@media(any-pointer:coarse)]:shrink-0 ${
            actionFocus ? 'tutorial-attention' : ''
          }`}
          title={dealerActionLabel ?? 'Toggle AFK'}
          aria-label={dealerActionLabel}
        >
          <Coffee size={20} />
        </button>
      )}
      {renderStatus()}
    </div>
  );
};
