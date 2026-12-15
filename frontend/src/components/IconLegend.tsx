import React from 'react';
import { Modal } from './Modal';
import { HELP_ENTRIES } from '../helpContent';

interface IconLegendProps {
  open: boolean;
  onClose: () => void;
}

export const IconLegend: React.FC<IconLegendProps> = ({ open, onClose }) => (
  <Modal open={open} title="Icon legend" onClose={onClose} testId="icon-legend">
    <p className="text-sm text-muted mb-4">
      Every control in the header and the player list, and what it does.
    </p>
    <ul className="space-y-3">
      {HELP_ENTRIES.map((entry) => {
        const Icon = entry.icon;
        return (
          <li key={entry.id} className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="shrink-0 flex items-center justify-center w-10 h-10 rounded-xl bg-surface-2 border border-line text-mid-text text-sm font-bold"
            >
              {Icon ? <Icon size={18} /> : entry.symbol}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-content">{entry.name}</span>
              <span className="block text-sm text-muted">{entry.description}</span>
            </span>
          </li>
        );
      })}
    </ul>
  </Modal>
);
