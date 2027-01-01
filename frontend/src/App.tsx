import { useCallback, useEffect, useRef, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { JoinView } from './components/JoinView';
import { Header } from './components/Header';
import { VotingPanel } from './components/VotingPanel';
import { PlayerList } from './components/PlayerList';
import { Imprint } from './components/Imprint';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import { Footer } from './components/Footer';
import { TutorialDialog } from './components/TutorialDialog';
import { useGameState } from './hooks/useGameState';
import { useTheme } from './hooks/useTheme';
import { useHashRoute } from './hooks/useHashRoute';
import { useTutorial } from './hooks/useTutorial';
import { ACTIONS, DESKTOP_MEDIA_QUERY, ROLES } from './constants';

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

const focusVisibleControl = (element: HTMLElement | null): boolean => {
  if (!element?.isConnected || element.getClientRects().length === 0) {
    return false;
  }
  element.focus({ preventScroll: true });
  return document.activeElement === element;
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
    joinRoom,
    pauseRoom,
    resumeRoom
  } = useGameState();

  const { theme, setTheme } = useTheme();
  const { tutorialOpen, openTutorial, closeTutorial } = useTutorial();
  const [tutorialFromRoom, setTutorialFromRoom] = useState(false);

  // Remember the control that opened the tour so focus returns there on close.
  // Use the clicked control rather than document.activeElement: some browsers
  // do not move focus to buttons on pointer click, so activeElement may still
  // be a previously focused input or room control. If the opener was inside
  // the mobile drawer (which closes when the action fires), the close handler
  // falls back to the drawer trigger so keyboard users do not lose their place.
  const tutorialReturnFocus = useRef<HTMLElement | null>(null);
  const focusRestoreFrame = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (focusRestoreFrame.current !== null) {
        window.cancelAnimationFrame(focusRestoreFrame.current);
        focusRestoreFrame.current = null;
      }
    },
    []
  );

  const handleOpenTutorial = useCallback((opener?: HTMLElement) => {
    const active = opener ?? document.activeElement;
    tutorialReturnFocus.current =
      active instanceof HTMLElement && active !== document.body ? active : null;
    if (isJoined) {
      // Opening the tour leaves the room: the socket is closed so the server
      // removes this participant, and it reconnects when the tour closes.
      setTutorialFromRoom(true);
      pauseRoom?.();
    } else {
      setTutorialFromRoom(false);
    }
    openTutorial();
  }, [isJoined, openTutorial, pauseRoom]);
  const handleCloseTutorial = useCallback(() => {
    const target = tutorialReturnFocus.current;
    tutorialReturnFocus.current = null;
    closeTutorial();
    if (tutorialFromRoom) {
      resumeRoom?.();
      setTutorialFromRoom(false);
    }
    if (focusRestoreFrame.current !== null) {
      window.cancelAnimationFrame(focusRestoreFrame.current);
    }
    focusRestoreFrame.current = window.requestAnimationFrame(() => {
      focusRestoreFrame.current = null;
      if (focusVisibleControl(target)) {
        return;
      }
      const isDesktopViewport =
        typeof window.matchMedia !== 'function' ||
        window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
      const fallback =
        document.querySelector<HTMLElement>('[data-testid="join-tour-button"]') ??
        document.querySelector<HTMLElement>('[data-testid="legal-back-button"]') ??
        (isDesktopViewport
          ? document.querySelector<HTMLElement>(
              '[data-testid="desktop-controls"] button[aria-label="How to play"]'
            ) ??
            document.querySelector<HTMLElement>(
              '[data-testid="desktop-controls"] button:not([disabled])'
            )
          : document.querySelector<HTMLElement>('[data-testid="header-menu-toggle"]'));
      fallback?.focus({ preventScroll: true });
    });
  }, [closeTutorial, resumeRoom, tutorialFromRoom]);

  // The practice-table tour is opt-in only: it opens from the join screen's
  // tour link or the in-game How to play control, never automatically, so the
  // join screen can introduce the app first and nothing covers a live room
  // uninvited. When opened from a room, the participant leaves the room for
  // the duration of the tour and rejoins automatically when it closes.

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

  // Render the tour independently of the legal-page route branches so a
  // route change (e.g. browser back/forward) cannot unmount the dialog without
  // running its close path; it stays open until the user closes it, then
  // resumes any paused room connection and does not reopen on return.
  const tutorialOverlay = tutorialOpen ? (
    <TutorialDialog
      onClose={handleCloseTutorial}
      returnToRoom={tutorialFromRoom}
    />
  ) : null;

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
        {tutorialOverlay}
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
        {tutorialOverlay}
      </div>
    );
  }

  return (
    <div className={pageShellClass}>
      {!isJoined ? (
        <div className="flex-1 flex flex-col">
          <JoinView
            initialRoomID={roomID}
            initialName={name}
            onJoin={joinRoom}
            onOpenTutorial={handleOpenTutorial}
            theme={theme}
            onSetTheme={setTheme}
          />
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
            onOpenTutorial={handleOpenTutorial}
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
      {tutorialOverlay}
    </div>
  );
}

export default App;
