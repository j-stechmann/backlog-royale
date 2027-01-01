import React, { useRef } from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import { UserStatus } from './UserStatus';
import type { User } from '../hooks/useBacklogRoyale';
import { ROLES } from '../constants';
import { focusStateClasses } from '../utils/focusState';
import type { FocusState } from '../utils/focusState';

interface PlayerListProps {
  users: User[];
  currentUserID: string;
  reveal: boolean;
  isDealer: boolean;
  canManageRound: boolean;
  /** Pin the dealer's per-row AFK action visible (guided tutorial only). */
  revealDealerActions?: boolean;
  /** Tutorial-only cue on the Reveal Results button. */
  revealFocus?: FocusState;
  /** Tutorial-only cue on the Next Round button. */
  resetFocus?: FocusState;
  /** Tutorial-only cue on the dealer's per-row AFK controls. */
  dealerActionFocus?: boolean;
  disabled?: boolean;
  onReveal: () => void;
  onReset: () => void;
  onToggleAFK: (userId: string) => void;
}

export const PlayerList: React.FC<PlayerListProps> = ({
  users,
  currentUserID,
  reveal,
  isDealer,
  canManageRound,
  revealDealerActions = false,
  revealFocus,
  resetFocus,
  dealerActionFocus = false,
  disabled = false,
  onReveal,
  onReset,
  onToggleAFK,
}) => {
  const players = users.filter((u) => u.role === ROLES.PLAYER);
  const votedPlayersCount = players.filter((u) => u.hasVoted).length;
  const revealFocusClass = focusStateClasses(revealFocus);
  const resetFocusClass = focusStateClasses(resetFocus);
  const rowRefs = useRef(new Map<string, HTMLDivElement>());

  const handleToggleAFK = (userId: string, keyboardActivated?: boolean) => {
    if (keyboardActivated) {
      // The per-row AFK button unmounts once the player goes AFK; move focus
      // to the surviving row first so keyboard users keep their place.
      rowRefs.current.get(userId)?.focus({ preventScroll: true });
    }
    onToggleAFK(userId);
  };

  return (
    <section
      aria-label="Players"
      className="bg-surface rounded-2xl shadow-sm border border-line overflow-hidden"
    >
      {canManageRound && (
        <div className="p-4 border-b border-line bg-surface-2/50 flex flex-col sm:flex-row sm:items-center gap-2">
          <button
            onClick={onReveal}
            disabled={disabled || reveal || players.length === 0 || !players.every((u) => u.hasVoted)}
            className={`w-full sm:w-auto sm:flex-1 flex items-center justify-center gap-2 bg-surface text-mid-text border border-line px-4 py-2.5 rounded-xl hover:border-accent hover:text-accent-text transition-all text-sm font-bold disabled:opacity-50 active:scale-95 shadow-sm ${revealFocusClass}`}
          >
            <Eye size={18} /> {`Reveal Results (${votedPlayersCount}/${players.length})`}
          </button>
          <button
            onClick={onReset}
            disabled={disabled}
            className={`w-full sm:w-auto sm:flex-1 flex items-center justify-center gap-2 bg-accent text-white px-4 py-2.5 rounded-xl hover:bg-accent-strong transition-all text-sm font-bold active:scale-95 shadow-lg shadow-accent/20 dark:shadow-black/30 disabled:opacity-50 disabled:cursor-not-allowed ${resetFocusClass}`}
          >
            <RotateCcw size={18} /> Next Round
          </button>
        </div>
      )}
      <div className="divide-y divide-line">
        {users.map((user) => (
          <div
            key={user.id}
            ref={(node) => {
              if (node) rowRefs.current.set(user.id, node);
              else rowRefs.current.delete(user.id);
            }}
            tabIndex={-1}
            data-testid={`player-row-${user.id}`}
            className="p-4 flex justify-between items-center group focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent-text"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                  user.id === currentUserID ? 'bg-accent text-white' : 'bg-surface-3 text-mid-text'
                }`}
              >
                {user.name.charAt(0).toUpperCase()}
              </div>
              <span className={`font-medium truncate ${user.id === currentUserID ? 'text-accent-text' : 'text-content'}`}>
                {user.name} {user.id === currentUserID && <span className="text-[10px] text-muted">(You)</span>}
                {user.role === ROLES.DEALER && (
                  <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-warn-soft text-warn-strong">
                    DEALER
                  </span>
                )}
                {user.role === ROLES.AFK && (
                  <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-accent-soft text-accent-strong">
                    AFK
                  </span>
                )}
              </span>
            </div>
            <UserStatus
              role={user.role}
              hasVoted={user.hasVoted}
              vote={user.vote}
              reveal={reveal}
              isDealerAction={isDealer && user.id !== currentUserID}
              showDealerAction={revealDealerActions}
              actionFocus={dealerActionFocus}
              dealerActionLabel={`Send ${user.name} AFK`}
              disabled={disabled}
              onToggleAFK={(keyboardActivated) =>
                handleToggleAFK(user.id, keyboardActivated)
              }
            />
          </div>
        ))}
      </div>
    </section>
  );
};
