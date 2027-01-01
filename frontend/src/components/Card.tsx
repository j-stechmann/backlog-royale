import React from 'react';
import { getTheme } from '../utils/theme';
import { CardFront } from './CardFront';
import { ABSTAIN_VALUE } from '../constants';

interface CardProps {
  value: string;
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
  /** Tutorial-only pulsing cue around an eligible card. */
  focusActive?: boolean;
}

export const Card: React.FC<CardProps> = ({
  value,
  selected,
  onClick,
  disabled,
  focusActive = false,
}) => {
  const theme = getTheme(value);

  return (
    <div className="m-2">
      <button
        onClick={onClick}
        disabled={disabled}
        aria-label={value === ABSTAIN_VALUE ? 'Abstain' : value}
        className={`
          w-16 h-24 sm:w-24 sm:h-36 p-0 rounded-[10px] sm:rounded-[14px] transition-all duration-300 relative overflow-hidden group
          ${selected
            ? `transform -translate-y-4 shadow-2xl ${theme.shadow} ring-4 ${theme.ring}`
            : 'hover:shadow-xl hover:-translate-y-1'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed grayscale-[0.5]' : 'cursor-pointer'}
          ${focusActive ? 'tutorial-attention' : ''}
        `}
      >
        <CardFront
          value={value}
          theme={theme}
          variant={selected ? 'value' : 'neutral'}
          className="w-full h-full"
        />
      </button>
    </div>
  );
};
