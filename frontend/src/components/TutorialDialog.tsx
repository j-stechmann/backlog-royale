import React, { useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lightbulb,
  MonitorX,
  MousePointerClick,
  RotateCcw,
} from 'lucide-react';
import { Header } from './Header';
import { TutorialPractice } from './TutorialPractice';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { ROLES } from '../constants';
import { TUTORIAL_STEPS } from '../tutorial/steps';
import {
  getSelf,
  practiceReducer,
  reseedFixtureVotes,
  restoreFixtureAfkPlayers,
} from '../tutorial/practiceRoom';
import type {
  PracticeAction,
  PracticeState,
} from '../tutorial/practiceRoom';
import { focusStateClasses } from '../utils/focusState';

interface TutorialDialogProps {
  onClose: () => void;
  /** True when the tutorial was opened from a live room and closing rejoins it. */
  returnToRoom?: boolean;
}

const secondaryButtonClass =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-bold text-mid-text transition-all hover:border-accent hover:text-accent-text active:scale-95 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text';

const primaryButtonClass =
  'inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-accent px-5 text-sm font-bold text-white shadow-lg shadow-accent/20 transition-all hover:bg-accent-strong active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text dark:shadow-black/30';

// Below these dimensions the fixed guide + task/navigation panels cannot fit
// alongside the practice table (notably landscape phones, which use the
// desktop layout by width but have very little vertical space), so show a
// warning instead of a clipped tutorial.
const MIN_VIEWPORT_WIDTH = 320;
const MIN_VIEWPORT_HEIGHT = 440;

// Only the tooltip owned by the practice table should shield the tour from
// Escape/outside-press. A live room left mounted behind the dialog can still
// have its own pinned card-guide tooltip in the document body.
const TUTORIAL_TOOLTIP_SELECTOR = '[data-tooltip-layer="tutorial"]';

const isViewportTooSmall = () =>
  typeof window !== 'undefined' &&
  (window.innerWidth < MIN_VIEWPORT_WIDTH || window.innerHeight < MIN_VIEWPORT_HEIGHT);

export const TutorialDialog: React.FC<TutorialDialogProps> = ({
  onClose,
  returnToRoom = false,
}) => {
  const skipLabel = returnToRoom ? 'Skip and return to room' : 'Skip tour';
  const finishLabel = returnToRoom ? 'Finish and return to room' : 'Finish';
  const [stepIndex, setStepIndex] = useState(0);
  const step = TUTORIAL_STEPS[stepIndex];
  const [practice, setPractice] = useState<PracticeState>(
    () => TUTORIAL_STEPS[0].fixture
  );
  const [resetCount, setResetCount] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const warningHeadingRef = useRef<HTMLHeadingElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const footerScrollRef = useRef<HTMLDivElement>(null);
  const taskRef = useRef<HTMLDivElement>(null);
  const lastFooterStepRef = useRef<number | null>(null);
  const lastFooterResetRef = useRef(0);
  const lastScrollStepRef = useRef<number | null>(null);
  const lastScrollResetRef = useRef(0);
  const focusedResetRef = useRef(0);
  const isDesktop = useIsDesktop();
  const [viewportTooSmall, setViewportTooSmall] = useState(isViewportTooSmall);

  useEffect(() => {
    const update = () => setViewportTooSmall(isViewportTooSmall());
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    if (viewportTooSmall) {
      warningHeadingRef.current?.focus();
      return;
    }
    // The guide heading is a different DOM node on desktop and mobile, so a
    // breakpoint change while it (or the Reset button) is focused would
    // otherwise drop focus. Radix FocusScope's MutationObserver can move it to
    // the dialog container before this passive effect runs, so treat that
    // container as lost focus too. Controls that survive the layout swap
    // (e.g. Next) keep their focus.
    const active = document.activeElement;
    const focusLost =
      !active ||
      active === document.body ||
      active === document.documentElement ||
      active === contentRef.current;
    if (focusLost) {
      headingRef.current?.focus();
    }
  }, [viewportTooSmall, isDesktop]);

  const task = step.task;
  // Below the desktop breakpoint the role toggles live in the mobile menu, so
  // layout-specific copy points the learner at the menu instead of the header.
  const guideBody = !isDesktop && step.mobileBody ? step.mobileBody : step.body;
  const taskPrompt = task
    ? !isDesktop && task.mobilePrompt
      ? task.mobilePrompt
      : task.prompt
    : '';
  // Completion tracks the live practice state rather than latching, so
  // undoing the lesson action (stepping down, returning from AFK, starting
  // the next round) returns the strip to “Your turn” and re-arms its cue.
  const completed = task ? task.isComplete(practice) : false;
  const isLast = stepIndex === TUTORIAL_STEPS.length - 1;
  const self = getSelf(practice);
  const isDealer = self?.role === ROLES.DEALER;
  const isAFK = self?.role === ROLES.AFK;
  const focusState = (target: 'afk-toggle' | 'dealer-toggle' | 'next') =>
    step.focus === target ? (completed ? 'complete' : 'active') : undefined;
  const afkToggleDisabled = !step.roleToggles.includes('afk');
  const dealerToggleDisabled = !step.roleToggles.includes('dealer');

  // If the exact target is below the fold (e.g. Reveal Results or the player
  // rows), scroll the dialog body to bring it into view when the step changes
  // so the pulsing cue is actually visible instead of just describing an
  // off-screen control. On desktop the guide is sticky inside this area; on
  // mobile it lives in the fixed bottom panel, outside this scroll area.
  // Steps whose target is outside this container (the header toggles, the
  // footer Next button, or the recap) reset the body to the top instead, so
  // the previous step's scroll position cannot hide the new step's panel.
  useEffect(() => {
    if (viewportTooSmall) return;
    const container = scrollRef.current;
    if (!container) return;
    let frame = 0;
    const stepChanged = lastScrollStepRef.current !== stepIndex;
    const resetChanged = lastScrollResetRef.current !== resetCount;
    lastScrollStepRef.current = stepIndex;
    lastScrollResetRef.current = resetCount;
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = reduceMotion ? 'auto' : 'smooth';

    const scrollToTop = () => {
      if (typeof container.scrollTo === 'function') {
        container.scrollTo({ top: 0, behavior });
      } else {
        container.scrollTop = 0;
      }
    };

    const scrollToTarget = (resetIfNoTarget: boolean) => {
      frame = 0;
      const target = container.querySelector<HTMLElement>('.tutorial-attention');
      if (!target) {
        if (resetIfNoTarget) scrollToTop();
        return;
      }
      if (typeof target.scrollIntoView !== 'function') return;
      const rect = target.getBoundingClientRect();
      const area = container.getBoundingClientRect();
      const pad = 16;
      if (rect.top < area.top + pad || rect.bottom > area.bottom - pad) {
        target.scrollIntoView({
          block: 'center',
          behavior,
        });
      }
    };

    const scheduleScroll = (resetIfNoTarget = false) => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => scrollToTarget(resetIfNoTarget));
    };
    const handleViewportChange = () => scheduleScroll(false);

    scheduleScroll(stepChanged || resetChanged);
    window.addEventListener('resize', handleViewportChange);
    const viewport = window.visualViewport;
    viewport?.addEventListener('resize', handleViewportChange);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', handleViewportChange);
      viewport?.removeEventListener('resize', handleViewportChange);
    };
  }, [stepIndex, isDesktop, viewportTooSmall, resetCount]);

  // On narrow/short screens the guide and task strip share the footer's
  // scroll area. Return to the top of the new guide on step changes, but bring
  // the task strip into view when its state changes (especially when
  // completion feedback and a Worth knowing note expand below the guide).
  useEffect(() => {
    if (viewportTooSmall || isDesktop) return;
    const container = footerScrollRef.current;
    if (!container) return;
    const stepChanged = lastFooterStepRef.current !== stepIndex;
    const resetChanged = lastFooterResetRef.current !== resetCount;
    lastFooterStepRef.current = stepIndex;
    lastFooterResetRef.current = resetCount;
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = reduceMotion ? 'auto' : 'smooth';

    const frame = window.requestAnimationFrame(() => {
      const taskElement = taskRef.current;
      if (stepChanged || resetChanged || !taskElement) {
        if (typeof container.scrollTo === 'function') {
          container.scrollTo({ top: 0, behavior });
        } else {
          container.scrollTop = 0;
        }
        return;
      }

      const containerRect = container.getBoundingClientRect();
      const taskRect = taskElement.getBoundingClientRect();
      const pad = 8;
      const visibleTop = containerRect.top + pad;
      const visibleBottom = containerRect.bottom - pad;
      if (taskRect.top >= visibleTop && taskRect.bottom <= visibleBottom) {
        return;
      }

      const available = visibleBottom - visibleTop;
      const alignedTop =
        taskRect.height <= available
          ? taskRect.bottom - visibleBottom + container.scrollTop
          : taskRect.top - visibleTop + container.scrollTop;
      const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
      const nextTop = Math.max(0, Math.min(alignedTop, maxScroll));
      if (Math.abs(nextTop - container.scrollTop) < 1) return;
      if (typeof container.scrollTo === 'function') {
        container.scrollTo({ top: nextTop, behavior });
      } else {
        container.scrollTop = nextTop;
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [stepIndex, completed, viewportTooSmall, isDesktop, resetCount]);

  const goToStep = (nextIndex: number) => {
    const next = TUTORIAL_STEPS[nextIndex];
    if (!next) return;
    setStepIndex(nextIndex);
    setPractice(next.fixture);
    headingRef.current?.focus();
  };

  const handlePracticeAction = (action: PracticeAction) => {
    setPractice((current) => {
      let nextPractice = practiceReducer(current, action);
      // Fixtures that start revealed describe a finished round: after RESET
      // the next round should start with cleared votes instead of re-seeding
      // the previous round's votes.
      if (
        action.type === 'RESET' &&
        nextPractice !== current &&
        !step.fixture.reveal
      ) {
        nextPractice = reseedFixtureVotes(
          restoreFixtureAfkPlayers(nextPractice, step.fixture),
          step.fixture
        );
      }
      return nextPractice;
    });
  };

  // Run after commit so VotingPanel's own view-change focus effect cannot
  // steal focus from the guide heading when Reset changes the practice view.
  useEffect(() => {
    if (focusedResetRef.current === resetCount) return;
    focusedResetRef.current = resetCount;
    headingRef.current?.focus();
  }, [resetCount]);

  const resetPractice = () => {
    setPractice(step.fixture);
    setResetCount((count) => count + 1);
  };

  // On desktop the guide is a side card beside the practice table. Below the
  // desktop breakpoint it joins the bottom task/navigation panel so it stays
  // fully visible without eating a separate card's worth of vertical space.
  const guide = isDesktop ? (
    <aside
      aria-label="Tour guide"
      className="sticky top-6 min-h-0 self-start overflow-y-auto rounded-3xl border border-line bg-surface p-6 shadow-sm"
    >
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-3xl font-black leading-tight tracking-tight text-content outline-none"
      >
        {step.title}
      </h2>
      <div className="mt-4 space-y-4 text-[length:1rem] leading-relaxed text-content">
        {guideBody}
      </div>

      <button
        type="button"
        onClick={resetPractice}
        className={`mt-5 h-10 ${secondaryButtonClass}`}
      >
        <RotateCcw size={16} aria-hidden="true" />
        Reset
      </button>
    </aside>
  ) : (
    <aside
      aria-label="Tour guide"
      className="border-b border-line py-3"
    >
      <div className="flex items-start justify-between gap-3">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="min-w-0 text-lg font-black leading-tight tracking-tight text-content outline-none"
        >
          {step.title}
        </h2>
        <button
          type="button"
          onClick={resetPractice}
          className="inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-xs font-bold text-mid-text transition-all hover:border-accent hover:text-accent-text active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
        >
          <RotateCcw size={14} aria-hidden="true" />
          Reset
        </button>
      </div>
      <div className="mt-1.5 space-y-2 text-sm leading-relaxed text-content">
        {guideBody}
      </div>
    </aside>
  );

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60" />
        <Dialog.Content
          ref={contentRef}
          className="fixed inset-0 z-50 flex flex-col bg-base text-content pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] focus:outline-none"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (viewportTooSmall ? warningHeadingRef : headingRef).current?.focus();
          }}
          onEscapeKeyDown={(event) => {
            // Let the practice-table card-guide tooltip handle Escape without
            // dismissing the tour. Ignore tooltips left open by the live room.
            if (document.querySelector(TUTORIAL_TOOLTIP_SELECTOR)) {
              event.preventDefault();
            }
          }}
          onInteractOutside={(event) => {
            // The card-guide tooltip is portaled outside Dialog.Content; a
            // pointer press inside it is part of the tooltip interaction (it
            // stays open there), not a request to close the whole tutorial.
            const target = event.detail.originalEvent.target;
            if (
              target instanceof Element &&
              target.closest(TUTORIAL_TOOLTIP_SELECTOR)
            ) {
              event.preventDefault();
            }
          }}
        >
          <Dialog.Title className="sr-only">How to play</Dialog.Title>
          <Dialog.Description className="sr-only">
            A guided practice table with fictional players.
          </Dialog.Description>

          {viewportTooSmall ? (
            <div
              role="alert"
              className="flex flex-1 items-center justify-center p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
            >
              <div className="max-w-sm rounded-3xl border border-line bg-surface p-6 text-center shadow-sm">
                <MonitorX
                  size={40}
                  aria-hidden="true"
                  className="mx-auto text-accent-text"
                />
                <h2
                  ref={warningHeadingRef}
                  tabIndex={-1}
                  className="mt-4 text-2xl font-black leading-tight tracking-tight text-content outline-none"
                >
                  View too small
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-mid-text">
                  Rotate your device to portrait, enlarge the window, or adjust
                  your zoom level to take the tour.
                </p>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className={`mt-5 min-h-10 w-full py-2 text-center leading-tight ${secondaryButtonClass}`}
                  >
                    {skipLabel}
                  </button>
                </Dialog.Close>
              </div>
            </div>
          ) : (
            <>
          {/* Reuse the real header and mobile menu. In the tour, the role
              controls move into the menu on narrow screens (like the app) and
              Skip tour replaces the live-room controls. */}
          <Header
            roomID="practice"
            roomTestId="tutorial-room-id"
            testIdPrefix="tutorial-"
            isAFK={isAFK}
            isDealer={isDealer}
            onToggleAFK={() => handlePracticeAction({ type: 'TOGGLE_AFK' })}
            onToggleRole={() => handlePracticeAction({ type: 'TOGGLE_ROLE' })}
            tour={{
              onSkip: onClose,
              skipLabel,
              afkFocusState: focusState('afk-toggle'),
              dealerFocusState: focusState('dealer-toggle'),
              afkDisabled: afkToggleDisabled,
              dealerDisabled: dealerToggleDisabled,
            }}
          />

          {/* The dialog body is the single scroll area. On desktop the guide
              is sticky beside the table; on mobile the guide lives in the
              fixed bottom panel, so auto-scrolling a target can never push the
              explanation off-screen. */}
          <div
            ref={scrollRef}
            data-testid="tutorial-body-scroll"
            className="min-h-0 flex-1 overflow-y-auto"
          >
            <div
              className={`mx-auto grid max-w-6xl px-4 sm:px-6 ${
                isDesktop
                  ? 'gap-6 py-6 lg:grid-cols-[minmax(21rem,26rem)_minmax(0,1fr)]'
                  : 'py-4'
              }`}
            >
              {isDesktop && guide}

              <section aria-label="Practice table" className="min-w-0">
                <TutorialPractice
                  key={step.id}
                  state={practice}
                  focusTarget={step.focus}
                  completed={completed}
                  onAction={handlePracticeAction}
                />
              </section>
            </div>
          </div>

          <div
            data-testid="tutorial-footer-panel"
            className="flex max-h-[60dvh] shrink-0 flex-col border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
          >
            <div
              ref={footerScrollRef}
              data-testid="tutorial-footer-scroll"
              className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-6"
            >
              <div className="mx-auto max-w-6xl pb-3">
                {!isDesktop && guide}
                {task && (
                  <div
                    ref={taskRef}
                    role="status"
                    aria-live="polite"
                    className={`mt-3 flex items-start gap-3 rounded-2xl border px-4 py-3 transition-colors duration-300 ${
                      completed
                        ? 'tutorial-task-complete border-ok bg-ok/10'
                        : 'border-accent bg-accent-soft'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ${
                        completed ? 'bg-ok' : 'bg-accent'
                      }`}
                    >
                      {completed ? (
                        <Check size={16} strokeWidth={3} />
                      ) : (
                        <MousePointerClick size={15} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-bold uppercase tracking-wide ${
                          completed ? 'text-content' : 'text-accent-strong'
                        }`}
                      >
                        {completed ? 'Task complete' : 'Your turn'}
                      </p>
                      <p
                        className={`mt-0.5 text-sm leading-relaxed text-content sm:text-[length:1rem] ${
                          completed ? 'font-medium' : 'font-semibold'
                        }`}
                      >
                        {completed ? task.feedback ?? '' : taskPrompt}
                      </p>
                      {completed && task.insight && (
                        <p className="mt-1.5 flex items-start gap-1.5 text-sm leading-relaxed text-mid-text">
                          <Lightbulb
                            size={15}
                            aria-hidden="true"
                            className="mt-0.5 shrink-0 text-warn"
                          />
                          <span>
                            <strong className="font-bold text-content">
                              Worth knowing:
                            </strong>{' '}
                            {task.insight}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="shrink-0 border-t border-line px-4 sm:px-6">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2 sm:flex-nowrap sm:py-3">
                <button
                  type="button"
                  onClick={() => goToStep(stepIndex - 1)}
                  disabled={stepIndex === 0}
                  className={`h-10 whitespace-nowrap ${secondaryButtonClass}`}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  Back
                </button>

                <p
                  aria-live="polite"
                  className="mx-auto text-xs font-bold text-muted tabular-nums whitespace-nowrap"
                >
                  Step {stepIndex + 1} of {TUTORIAL_STEPS.length}
                </p>

                {isLast ? (
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      className={`${primaryButtonClass} ${
                        returnToRoom ? 'w-full sm:w-auto' : ''
                      }`}
                    >
                      {finishLabel}
                    </button>
                  </Dialog.Close>
                ) : (
                  <button
                    type="button"
                    onClick={() => goToStep(stepIndex + 1)}
                    className={`${primaryButtonClass} ${focusStateClasses(
                      focusState('next')
                    )}`}
                  >
                    Next
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
