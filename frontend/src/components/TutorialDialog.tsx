import React, { useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lightbulb,
  MousePointerClick,
  RotateCcw,
  X,
} from 'lucide-react';
import { Logo } from './Logo';
import { AfkToggle, DealerToggle } from './HeaderControls';
import { TutorialPractice } from './TutorialPractice';
import { ROLES } from '../constants';
import { TUTORIAL_STEPS } from '../tutorial/steps';
import { getSelf, practiceReducer } from '../tutorial/practiceRoom';
import type {
  PracticeAction,
  PracticeState,
} from '../tutorial/practiceRoom';

interface TutorialDialogProps {
  onClose: () => void;
}

const secondaryButtonClass =
  'inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-bold text-mid-text transition-all hover:border-accent hover:text-accent-text active:scale-95 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text';

// Matches the inactive header controls (AfkToggle / DealerToggle) so the Skip
// tour button reads as part of the same toolbar.
const headerButtonClass =
  'inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-bold text-mid-text shadow-sm transition-all hover:border-accent hover:text-accent-text active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text';

const primaryButtonClass =
  'inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-5 text-sm font-bold text-white shadow-lg shadow-accent/20 transition-all hover:bg-accent-strong active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text dark:shadow-black/30';

export const TutorialDialog: React.FC<TutorialDialogProps> = ({ onClose }) => {
  const [stepIndex, setStepIndex] = useState(0);
  const step = TUTORIAL_STEPS[stepIndex];
  const [session, setSession] = useState<{
    practice: PracticeState;
    completed: boolean;
  }>(() => ({ practice: TUTORIAL_STEPS[0].fixture, completed: false }));
  const headingRef = useRef<HTMLHeadingElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { practice, completed } = session;
  const task = step.task;
  const isLast = stepIndex === TUTORIAL_STEPS.length - 1;
  const self = getSelf(practice);
  const isDealer = self?.role === ROLES.DEALER;
  const isAFK = self?.role === ROLES.AFK;
  const focusState = (target: 'afk-toggle' | 'dealer-toggle') =>
    step.focus === target ? (completed ? 'complete' : 'active') : undefined;

  // If the exact target is below the fold (e.g. Reveal Results or the player
  // rows), bring it into view when the step changes so the pulsing cue is
  // actually visible instead of just describing an off-screen control.
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>('.tutorial-attention');
    if (!target) return;
    const frame = window.requestAnimationFrame(() => {
      if (typeof target.scrollIntoView !== 'function') return;
      const rect = target.getBoundingClientRect();
      const area = container.getBoundingClientRect();
      const pad = 16;
      if (rect.top < area.top + pad || rect.bottom > area.bottom - pad) {
        target.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [stepIndex]);

  const goToStep = (nextIndex: number) => {
    const next = TUTORIAL_STEPS[nextIndex];
    if (!next) return;
    setStepIndex(nextIndex);
    setSession({ practice: next.fixture, completed: false });
    headingRef.current?.focus();
  };

  const handlePracticeAction = (action: PracticeAction) => {
    setSession((current) => {
      const nextPractice = practiceReducer(current.practice, action);
      const completed =
        current.completed || (task ? task.isComplete(nextPractice) : false);
      return { practice: nextPractice, completed };
    });
  };

  const resetPractice = () => {
    setSession({ practice: step.fixture, completed: false });
    headingRef.current?.focus();
  };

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
          className="fixed inset-0 z-50 flex flex-col bg-base text-content pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] focus:outline-none"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            headingRef.current?.focus();
          }}
        >
          <Dialog.Description className="sr-only">
            A guided practice table with fictional players. Learn how a round
            works with or without a dealer, and what changes when you become
            dealer or go AFK.
          </Dialog.Description>

          <div className="shrink-0 border-b border-line bg-surface">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6">
              <Dialog.Title className="sr-only">How to play</Dialog.Title>
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Logo size={28} />
                <div className="flex min-w-0 items-center gap-2">
                  <span className="whitespace-nowrap text-xl font-bold text-content">
                    Backlog Royale
                  </span>
                  <span className="hidden text-line sm:inline" aria-hidden="true">
                    |
                  </span>
                  <span
                    data-testid="tutorial-room-id"
                    className="min-w-0 truncate font-medium text-muted"
                  >
                    practice
                  </span>
                </div>
              </div>

              {/* The real header controls, in the header bar — not in a
                  tutorial-only role panel. On narrow screens they wrap onto a
                  second row so they stay visible without a nested drawer. */}
              <div className="order-3 flex w-full items-center gap-2 sm:order-2 sm:w-auto">
                <AfkToggle
                  isAFK={isAFK}
                  focusState={focusState('afk-toggle')}
                  onClick={() => handlePracticeAction({ type: 'TOGGLE_AFK' })}
                />
                <DealerToggle
                  isDealer={isDealer}
                  focusState={focusState('dealer-toggle')}
                  onClick={() => handlePracticeAction({ type: 'TOGGLE_ROLE' })}
                />
              </div>

              <Dialog.Close asChild>
                <button
                  type="button"
                  className={`order-2 sm:order-3 ${headerButtonClass}`}
                >
                  <X size={16} aria-hidden="true" />
                  Skip tour
                </button>
              </Dialog.Close>
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto">
            <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(21rem,26rem)_minmax(0,1fr)] lg:items-start">
              <aside
                aria-label="Tour guide"
                className="rounded-3xl border border-line bg-surface p-6 shadow-sm lg:sticky lg:top-0"
              >
                <p className="text-xs font-bold uppercase tracking-wide text-accent-text">
                  How to play · {step.chapter}
                </p>
                <h2
                  ref={headingRef}
                  tabIndex={-1}
                  className="mt-1.5 text-3xl font-black leading-tight tracking-tight text-content outline-none"
                >
                  {step.title}
                </h2>
                <div className="mt-4 space-y-4 text-[length:1rem] leading-relaxed text-content">
                  {step.body}
                </div>

                <button
                  type="button"
                  onClick={resetPractice}
                  className={`mt-5 ${secondaryButtonClass}`}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  Reset practice table
                </button>
              </aside>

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

          <div className="shrink-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              {task && (
                <div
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
                      {completed ? task.feedback : task.prompt}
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

              <div className="flex items-center justify-between gap-3 py-3">
                <button
                  type="button"
                  onClick={() => goToStep(stepIndex - 1)}
                  disabled={stepIndex === 0}
                  className={secondaryButtonClass}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  Back
                </button>

                <p
                  aria-live="polite"
                  className="text-xs font-bold text-muted tabular-nums"
                >
                  Step {stepIndex + 1} of {TUTORIAL_STEPS.length}
                </p>

                {isLast ? (
                  <Dialog.Close asChild>
                    <button type="button" className={primaryButtonClass}>
                      Finish
                    </button>
                  </Dialog.Close>
                ) : (
                  <button
                    type="button"
                    onClick={() => goToStep(stepIndex + 1)}
                    className={primaryButtonClass}
                  >
                    Next
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
