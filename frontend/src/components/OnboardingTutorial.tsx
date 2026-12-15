import React, { useState } from 'react';
import { Coffee, Eye, HandHelping, RotateCcw } from 'lucide-react';
import { Modal } from './Modal';

interface TutorialStep {
  symbol?: string;
  icon?: React.ComponentType<{ size?: number }>;
  title: string;
  body: string;
}

const STEPS: TutorialStep[] = [
  {
    symbol: '1–21',
    title: 'Pick your estimate',
    body: 'Click a point card — 1, 2, 3, 5, 8, 13 or 21. Use "?" when you have no idea and "A" to abstain. You can change your vote any time before the reveal.',
  },
  {
    icon: Eye,
    title: 'Reveal the votes',
    body: 'Reveal Results shows every vote as a distribution, so outliers start the conversation. It unlocks once every player has voted.',
  },
  {
    icon: RotateCcw,
    title: 'Start the next round',
    body: 'Next Round clears all votes and returns everyone to the card grid.',
  },
  {
    icon: HandHelping,
    title: 'Become the dealer',
    body: "The dealer facilitates the round: sees the progress, manages reveal and reset — and deliberately doesn't vote. Anyone can take the seat.",
  },
  {
    icon: Coffee,
    title: 'Step out with AFK',
    body: 'Go AFK clears your vote and removes you from the progress count. Only you can return to the game.',
  },
  {
    symbol: '?',
    title: 'Look up any icon',
    body: 'The "?" button in the header opens the icon legend with every control explained.',
  },
];

interface OnboardingTutorialProps {
  open: boolean;
  onClose: () => void;
}

const TutorialDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [step, setStep] = useState(0);

  const current = STEPS[step];
  const Icon = current.icon;
  const isFirst = step === 0;
  const isLast = step === STEPS.length - 1;

  return (
    <Modal
      open
      title="Welcome to Backlog Royale"
      onClose={onClose}
      maxWidthClassName="max-w-lg"
      testId="onboarding-tutorial"
    >
      <p className="text-xs font-bold text-muted mb-4">
        Step {step + 1} of {STEPS.length}
      </p>

      <div className="flex flex-col items-center text-center gap-3 mb-6">
        <div className="w-16 h-16 rounded-2xl bg-accent-soft border border-accent/30 text-accent-text flex items-center justify-center text-2xl font-black">
          {Icon ? <Icon size={28} /> : current.symbol}
        </div>
        <h3 className="text-lg font-bold text-content">{current.title}</h3>
        <p className="text-sm text-mid-text max-w-sm">{current.body}</p>
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onClose}
          className="text-sm font-bold text-muted hover:text-content transition-colors px-2 py-2"
        >
          Skip tutorial
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            disabled={isFirst}
            className="px-4 py-2 rounded-xl text-sm font-bold bg-surface text-mid-text border border-line hover:border-accent hover:text-accent-text transition-all disabled:opacity-50"
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => (isLast ? onClose() : setStep((s) => s + 1))}
            className="px-4 py-2 rounded-xl text-sm font-bold bg-accent text-white hover:bg-accent-strong transition-all active:scale-95"
          >
            {isLast ? 'Start voting' : 'Next'}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export const OnboardingTutorial: React.FC<OnboardingTutorialProps> = ({ open, onClose }) =>
  open ? <TutorialDialog onClose={onClose} /> : null;
