import React from 'react';
import { getTheme } from '../utils/theme';
import { CardSurface } from './CardSurface';
import { ABSTAIN_VALUE } from '../constants';

interface CardProps {
  value: string;
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
}

export const Card: React.FC<CardProps> = ({ value, selected, onClick, disabled }) => {
  const theme = getTheme(value);

  return (
    <div className="m-2">
      <button
        onClick={onClick}
        disabled={disabled}
        aria-label={value === ABSTAIN_VALUE ? 'Abstain' : value}
        className={`
          w-16 h-24 sm:w-24 sm:h-36 rounded-xl border-2 transition-all duration-300 flex items-center justify-center text-2xl sm:text-4xl font-black relative overflow-hidden
          ${selected 
            ? `${theme.bg} ${theme.border} ${theme.text} transform -translate-y-4 shadow-2xl ${theme.shadow} ring-4 ${theme.ring}` 
            : `bg-surface border-line text-content-soft ${theme.hoverBorder} hover:shadow-xl hover:-translate-y-1`
          }
          ${disabled ? 'opacity-50 cursor-not-allowed grayscale-[0.5]' : 'cursor-pointer'}
        `}
      >
        <CardSurface value={value} textClassName={theme.text} />
      </button>
    </div>
  );
};
