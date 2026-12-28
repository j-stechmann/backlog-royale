import { useEffect, useRef } from 'react';
import { Toaster, toast } from 'sonner';
import { JoinView } from './components/JoinView';
import { Header } from './components/Header';
import { VotingPanel } from './components/VotingPanel';
import { PlayerList } from './components/PlayerList';
import { Imprint } from './components/Imprint';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import { Footer } from './components/Footer';
import { useGameState } from './hooks/useGameState';
import { useTheme } from './hooks/useTheme';
import { useHashRoute } from './hooks/useHashRoute';
import { ACTIONS, ROLES } from './constants';

// `viewport-fit=cover` lets the app extend into the full screen, so pad the
// page shell away from the status bar/notch (top), rounded corners/notch
// (left/right) and the home indicator (bottom). `min-h-dvh` is border-box, so
// this padding does not add page height.
const pageShellClass =
  'min-h-dvh flex flex-col pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)]';

// Sonner's default offsets (24px desktop, 16px mobile) plus the safe-area
// insets so fixed toasts clear the notch, rounded corners, and home indicator.
const toasterOffset = {
  top: 'calc(24px + env(safe-area-inset-top))',
  right: 'calc(24px + env(safe-area-inset-right))',
  bottom: 'calc(24px + env(safe-area-inset-bottom))',
  left: 'calc(24px + env(safe-area-inset-left))',
};
const toasterMobileOffset = {
  top: 'calc(16px + env(safe-area-inset-top))',
  right: 'calc(16px + env(safe-area-inset-right))',
  bottom: 'calc(16px + env(safe-area-inset-bottom))',
  left: 'calc(16px + env(safe-area-inset-left))',
};

function App() {
  const { route, navigate } = useHashRoute();
  const {
    roomID,
    name,
    userID,
    isJoined,
    selectedVote,
    setSelectedVote,
    roundKey,
    state,
    ready,
    connectionError,
    sendAction,
    joinRoom
  } = useGameState();

  const { theme, setTheme } = useTheme();

  const currentUser = state?.users.find(u => u.id === userID);
  const isDealer = currentUser?.role === ROLES.DEALER;
  const isAFK = currentUser?.role === ROLES.AFK;
  const hasDealer = !!state?.users.some(u => u.role === ROLES.DEALER);
  const canManageRound = !isAFK && (isDealer || !hasDealer);

  const prevRole = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (currentUser && prevRole.current !== undefined && prevRole.current !== currentUser.role) {
      setSelectedVote(null);
      if (currentUser.role === ROLES.DEALER) {
        toast.info('You are now the Dealer');
      } else if (currentUser.role === ROLES.AFK) {
        toast.info('You are now AFK');
      } else {
        toast.info('You are now a Player');
      }
    }
    prevRole.current = currentUser?.role;
  }, [currentUser, setSelectedVote]);

  const handleVote = (value: string) => {
    if (!state || !ready || state.reveal) return;
    setSelectedVote(value);
    sendAction(ACTIONS.VOTE, {
      vote: value,
      instance: state.instance,
      round: state.round,
    });
  };

  const actionsDisabled = !state || !ready;

  const handleReveal = () => sendAction(ACTIONS.REVEAL);
  const handleReset = () => sendAction(ACTIONS.RESET);

  const toggleAFK = (targetID?: string) => {
    sendAction(ACTIONS.TOGGLE_AFK, targetID ? { userId: targetID } : {});
  };

  const toggleRole = () => {
    sendAction(ACTIONS.TOGGLE_ROLE);
  };

  if (route === 'imprint') {
    return (
      <div className={pageShellClass}>
        <div className="flex-1 flex flex-col">
          <Imprint onBack={() => navigate(null)} />
        </div>
        <Footer />
        <Toaster
          position="top-center"
          richColors
          theme={theme}
          offset={toasterOffset}
          mobileOffset={toasterMobileOffset}
        />
      </div>
    );
  }

  if (route === 'privacy') {
    return (
      <div className={pageShellClass}>
        <div className="flex-1 flex flex-col">
          <PrivacyPolicy onBack={() => navigate(null)} />
        </div>
        <Footer />
        <Toaster
          position="top-center"
          richColors
          theme={theme}
          offset={toasterOffset}
          mobileOffset={toasterMobileOffset}
        />
      </div>
    );
  }

  return (
    <div className={pageShellClass}>
      {!isJoined ? (
        <div className="flex-1 flex flex-col">
          <JoinView initialRoomID={roomID} initialName={name} onJoin={joinRoom} theme={theme} onSetTheme={setTheme} />
        </div>
      ) : (
        <div className="flex-1 bg-base pb-4">
          <Header
            roomID={roomID}
            ready={ready}
            connectionError={connectionError}
            isAFK={isAFK}
            isDealer={isDealer}
            onToggleAFK={() => toggleAFK()}
            onToggleRole={toggleRole}
            disabled={actionsDisabled}
            theme={theme}
            onSetTheme={setTheme}
          />

          <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
            <div className="space-y-6">
              <VotingPanel
                isAFK={isAFK}
                isDealer={isDealer}
                selectedVote={selectedVote}
                onVote={handleVote}
                reveal={state?.reveal || false}
                onReturnToGame={() => toggleAFK()}
                users={state?.users || []}
                roundKey={roundKey}
                disabled={actionsDisabled}
              />

              <PlayerList
                users={state?.users || []}
                currentUserID={userID}
                reveal={state?.reveal || false}
                isDealer={isDealer}
                canManageRound={canManageRound}
                disabled={actionsDisabled}
                onReveal={handleReveal}
                onReset={handleReset}
                onToggleAFK={(id) => toggleAFK(id)}
              />
            </div>
          </main>
        </div>
      )}
      <Footer />
      <Toaster
          position="top-center"
          richColors
          theme={theme}
          offset={toasterOffset}
          mobileOffset={toasterMobileOffset}
        />
    </div>
  );
}

export default App;
