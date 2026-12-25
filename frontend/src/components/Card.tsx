import React, { useRef, useState } from 'react';
import { getTheme } from '../utils/theme';
import { CardFace } from './CardFace';
import { TooltipLayer, TooltipSurface } from './Tooltip';
import { ABSTAIN_VALUE } from '../constants';

interface CardProps {
  value: string;
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
}

export const Card: React.FC<CardProps> = ({ value, selected, onClick, disabled }) => {
  const theme = getTheme(value);
  const isDisabled = Boolean(disabled);
  const [hover, setHover] = useState<{
    target: 'card' | 'tooltip' | null;
    disabled: boolean;
  }>({ target: null, disabled: false });
  const cardRef = useRef<HTMLDivElement>(null);
  const lockedHovered =
    isDisabled && hover.disabled === isDisabled && hover.target !== null;

  const handleCardLeave = (event: React.MouseEvent<HTMLDivElement>) => {
    if (
      event.relatedTarget instanceof Element &&
      event.relatedTarget.closest('[data-tooltip-layer]') !== null
    ) {
      return;
    }
    setHover({ target: null, disabled: isDisabled });
  };

  const handleTooltipLeave = (event: React.PointerEvent<HTMLDivElement>) => {
    if (
      event.relatedTarget instanceof Node &&
      cardRef.current?.contains(event.relatedTarget)
    ) {
      return;
    }
    setHover({ target: null, disabled: isDisabled });
  };

  return (
    <div
      ref={cardRef}
      className="relative group m-2"
      onMouseEnter={() =>
        setHover({ target: isDisabled ? 'card' : null, disabled: isDisabled })
      }
      onMouseLeave={handleCardLeave}
    >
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
        {/* Decorative background pattern */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none">
          <div className="absolute top-0 left-0 w-full h-full" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, currentColor 1px, transparent 0)', backgroundSize: '12px 12px' }} />
        </div>

        {/* Top-left corner */}
        <div className={`absolute top-2 left-2 flex flex-col items-center leading-none ${theme.text}`}>
          <CardFace value={value} textClassName="text-xs sm:text-sm font-bold" iconClassName="w-3 h-3 sm:w-3.5 sm:h-3.5" />
        </div>

        {/* Bottom-right corner */}
        <div className={`absolute bottom-2 right-2 flex flex-col items-center leading-none rotate-180 ${theme.text}`}>
          <CardFace value={value} textClassName="text-xs sm:text-sm font-bold" iconClassName="w-3 h-3 sm:w-3.5 sm:h-3.5" />
        </div>

        {/* Center value */}
        <div className={`${theme.text} drop-shadow-sm`}>
          <CardFace value={value} textClassName="text-2xl sm:text-4xl font-black" iconClassName="w-6 h-6 sm:w-9 sm:h-9" />
        </div>
      </button>
      
      {disabled && (
        <TooltipLayer
          open={lockedHovered}
          anchorRef={cardRef}
          onDismiss={() => setHover({ target: null, disabled: isDisabled })}
          onPointerEnter={() => setHover({ target: 'tooltip', disabled: isDisabled })}
          onPointerLeave={handleTooltipLeave}
        >
          <TooltipSurface className="px-3 py-2 text-xs font-bold rounded-lg whitespace-nowrap">
            Voting is locked
          </TooltipSurface>
        </TooltipLayer>
      )}
    </div>
  );
};
