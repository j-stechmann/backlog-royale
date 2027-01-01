import React from 'react';
import { PlayerList } from './PlayerList';
import { VotingPanel } from './VotingPanel';
import { ROLES } from '../constants';
import type { TutorialFocusTarget } from '../tutorial/steps';
import { canManageRound, getSelf, YOU_ID } from '../tutorial/practiceRoom';
import type {
  PracticeAction,
  PracticeState,
} from '../tutorial/practiceRoom';

interface TutorialPracticeProps {
  state: PracticeState;
  focusTarget?: TutorialFocusTarget;
  completed: boolean;
  onAction: (action: PracticeAction) => void;
}

// The practice table composes the exact production components used in a real
// room, wired to a local reducer instead of the WebSocket. Nothing here can
// send actions to the server.
export const TutorialPractice: React.FC<TutorialPracticeProps> = ({
  state,
  focusTarget,
  completed,
  onAction,
}) => {
  const self = getSelf(state);
  const isDealer = self?.role === ROLES.DEALER;
  const isAFK = self?.role === ROLES.AFK;
  const canManage = canManageRound(state);
  const selectedVote =
    self?.role === ROLES.PLAYER && !state.reveal ? self.vote ?? null : null;
  const focusActive = !completed;
  // Pin the dealer's per-row AFK controls only for the lesson that asks for
  // them; every other dealer step matches the real game, where the control
  // appears on hover, keyboard focus, or hover-less devices.
  const pinDealerActions = focusTarget === 'dealer-actions' && focusActive;

  return (
    <div className="space-y-5">
      <VotingPanel
        isAFK={isAFK}
        isDealer={isDealer}
        selectedVote={selectedVote}
        onVote={(vote) => onAction({ type: 'VOTE', vote })}
        reveal={state.reveal}
        onReturnToGame={() => onAction({ type: 'TOGGLE_AFK' })}
        users={state.users}
        roundKey={`practice:${state.round}`}
        cardsFocus={focusTarget === 'cards' && focusActive}
        returnFocus={focusTarget === 'return' && focusActive}
        cardGuideOwner="tutorial"
      />

      <PlayerList
        users={state.users}
        currentUserID={YOU_ID}
        reveal={state.reveal}
        isDealer={isDealer}
        canManageRound={canManage}
        revealDealerActions={isDealer && pinDealerActions}
        revealFocus={
          focusTarget === 'reveal' ? (completed ? 'complete' : 'active') : undefined
        }
        resetFocus={
          focusTarget === 'reset' ? (completed ? 'complete' : 'active') : undefined
        }
        dealerActionFocus={focusTarget === 'dealer-actions' && focusActive}
        onReveal={() => onAction({ type: 'REVEAL' })}
        onReset={() => onAction({ type: 'RESET' })}
        onToggleAFK={(userId) => onAction({ type: 'TOGGLE_AFK', userId })}
      />
    </div>
  );
};
