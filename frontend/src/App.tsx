import { useEffect, useRef, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { JoinView } from './components/JoinView';
import { Header } from './components/Header';
import { VotingPanel } from './components/VotingPanel';
import { PlayerList } from './components/PlayerList';
import { Imprint } from './components/Imprint';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import { Footer } from './components/Footer';
import { IconLegend } from './components/IconLegend';
import { OnboardingTutorial } from './components/OnboardingTutorial';
import { useGameState } from './hooks/useGameState';
import { useTheme } from './hooks/useTheme';
import { useHashRoute } from './hooks/useHashRoute';
import { useOnboarding } from './hooks/useOnboarding';
import { ACTIONS, ROLES } from './constants';

function App() {
  const { route, navigate } = useHashRoute();
  const {
    roomID,
    name,
    userID,
    isJoined,
    selectedVote,
    setSelectedVote,
    state,
    connected,
    connectionError,
    sendAction,
    joinRoom
  } = useGameState();

  const { theme, setTheme } = useTheme();
  const onboarding = useOnboarding();
  const [legendOpen, setLegendOpen] = useState(false);
  const [tutorialDismissed, setTutorialDismissed] = useState(false);

  const tutorialOpen = isJoined && !onboarding.completed && !tutorialDismissed;
  const overlayOpen = legendOpen || tutorialOpen;

  const closeTutorial = () => {
    onboarding.complete();
    setTutorialDismissed(true);
  };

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
    if (state?.reveal) return;
    setSelectedVote(value);
    sendAction(ACTIONS.VOTE, { vote: value });
  };

  const handleReveal = () => sendAction(ACTIONS.REVEAL);
  const handleReset = () => {
    setSelectedVote(null);
    sendAction(ACTIONS.RESET);
  };

  const toggleAFK = (targetID?: string) => {
    sendAction(ACTIONS.TOGGLE_AFK, targetID ? { userId: targetID } : {});
  };

  const toggleRole = () => {
    sendAction(ACTIONS.TOGGLE_ROLE);
  };

  if (route === 'imprint') {
    return (
      <div className="min-h-dvh flex flex-col">
        <div className="flex-1 flex flex-col">
          <Imprint onBack={() => navigate(null)} />
        </div>
        <Footer />
        <Toaster position="top-center" richColors theme={theme} />
      </div>
    );
  }

  if (route === 'privacy') {
    return (
      <div className="min-h-dvh flex flex-col">
        <div className="flex-1 flex flex-col">
          <PrivacyPolicy onBack={() => navigate(null)} />
        </div>
        <Footer />
        <Toaster position="top-center" richColors theme={theme} />
      </div>
    );
  }

  return (
    <>
      <div className="min-h-dvh flex flex-col" inert={overlayOpen}>
        {!isJoined ? (
          <div className="flex-1 flex flex-col">
            <JoinView initialRoomID={roomID} initialName={name} onJoin={joinRoom} theme={theme} onSetTheme={setTheme} />
          </div>
        ) : (
          <div className="flex-1 bg-base pb-4">
            <Header
              roomID={roomID}
              connected={connected}
              connectionError={connectionError}
              isAFK={isAFK}
              isDealer={isDealer}
              onToggleAFK={() => toggleAFK()}
              onToggleRole={toggleRole}
              theme={theme}
              onSetTheme={setTheme}
              onOpenLegend={() => setLegendOpen(true)}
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
                />

                <PlayerList
                  users={state?.users || []}
                  currentUserID={userID}
                  reveal={state?.reveal || false}
                  isDealer={isDealer}
                  canManageRound={canManageRound}
                  onReveal={handleReveal}
                  onReset={handleReset}
                  onToggleAFK={(id) => toggleAFK(id)}
                />
              </div>
            </main>
          </div>
        )}
        <Footer />
        <Toaster position="top-center" richColors theme={theme} />
      </div>
      <IconLegend open={legendOpen} onClose={() => setLegendOpen(false)} />
      <OnboardingTutorial open={tutorialOpen} onClose={closeTutorial} />
    </>
  );
}

export default App;
