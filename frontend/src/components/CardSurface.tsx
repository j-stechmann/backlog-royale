import React from 'react';
import { CardFace } from './CardFace';

interface CardSurfaceProps {
  value: string;
  textClassName: string;
}

/**
 * Shared card interior (decorative pattern, corner values, center value).
 * Renders absolutely positioned children, so the host card element must be
 * `relative` (and `overflow-hidden` to clip the pattern/corners).
 */
export const CardSurface: React.FC<CardSurfaceProps> = ({ value, textClassName }) => (
  <>
    {/* Decorative background pattern */}
    <div className="absolute inset-0 opacity-[0.03] pointer-events-none">
      <div className="absolute top-0 left-0 w-full h-full" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, currentColor 1px, transparent 0)', backgroundSize: '12px 12px' }} />
    </div>

    {/* Top-left corner */}
    <div
      data-testid="card-corner-top-left"
      className={`absolute top-2 left-2 flex flex-col items-center leading-none ${textClassName}`}
    >
      <CardFace value={value} textClassName="text-xs sm:text-sm font-bold" iconClassName="w-3 h-3 sm:w-3.5 sm:h-3.5" />
    </div>

    {/* Bottom-right corner: explicit transform instead of rotate-180 (#218) */}
    <div
      data-testid="card-corner-bottom-right"
      className={`absolute bottom-2 right-2 flex flex-col items-center leading-none card-corner-rotated ${textClassName}`}
    >
      <CardFace value={value} textClassName="text-xs sm:text-sm font-bold" iconClassName="w-3 h-3 sm:w-3.5 sm:h-3.5" />
    </div>

    {/* Center value */}
    <div className={`${textClassName} drop-shadow-sm`}>
      <CardFace value={value} textClassName="text-2xl sm:text-4xl font-black" iconClassName="w-6 h-6 sm:w-9 sm:h-9" />
    </div>
  </>
);
