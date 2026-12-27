import React, { useId } from 'react';
import type { Theme } from '../utils/theme';
import { CardFace } from './CardFace';
import { CrownPaths } from './Crown';

const CORNER_CROWN_TRANSFORM = 'translate(1.89 0.84) scale(0.3)';

interface CardFrontProps {
  value: string;
  theme: Theme;
  variant?: 'value' | 'neutral';
  size?: 'mini' | 'large';
  className?: string;
}

/**
 * Unified card face shared by voting cards, vote-summary cards, and revealed
 * player-list mini cards. Card chrome, pattern, and both corner crowns live in
 * one SVG so they scale together; the center value is an HTML overlay.
 */
export const CardFront: React.FC<CardFrontProps> = ({
  value,
  theme,
  variant = 'value',
  size = 'large',
  className,
}) => {
  const patternId = `card-pattern-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const neutral = variant === 'neutral';
  const fillClassName = neutral ? 'fill-surface' : theme.svgBg;
  const strokeClassName = neutral ? `stroke-line ${theme.svgHoverBorder}` : theme.svgBorder;
  // Neutral cards keep a neutral pattern (currentColor); only the center face uses the value band color.
  const textClassName = neutral ? 'text-content-soft' : theme.text;
  const centerTextClassName = size === 'mini' ? 'font-black text-lg' : 'text-2xl sm:text-4xl font-black';
  const centerIconClassName = size === 'mini' ? 'w-5 h-5' : 'w-6 h-6 sm:w-9 sm:h-9';

  return (
    <div className={`relative ${textClassName} ${className ?? ''}`}>
      <svg
        viewBox="0 0 40 60"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <defs>
          <pattern id={patternId} width="6" height="6" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.6" fill="currentColor" />
          </pattern>
        </defs>
        <rect
          x="1"
          y="1"
          width="38"
          height="58"
          rx="6"
          className={`${fillClassName} ${strokeClassName} transition-[fill,stroke] duration-300`}
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
        <rect x="1" y="1" width="38" height="58" rx="6" fill={`url(#${patternId})`} opacity="0.05" />
        <g transform={CORNER_CROWN_TRANSFORM} className={neutral ? 'opacity-70' : undefined}>
          <CrownPaths muted={neutral} />
        </g>
        <g
          transform={`translate(40 60) rotate(180) ${CORNER_CROWN_TRANSFORM}`}
          className={neutral ? 'opacity-70' : undefined}
        >
          <CrownPaths muted={neutral} />
        </g>
      </svg>
      <div className={`absolute inset-0 flex items-center justify-center drop-shadow-sm ${theme.text}`}>
        <CardFace
          value={value}
          textClassName={centerTextClassName}
          iconClassName={centerIconClassName}
        />
      </div>
    </div>
  );
};
