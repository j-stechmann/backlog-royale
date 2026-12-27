import React from 'react';
import { CrownPaths } from './Crown';

interface CardBackProps {
  className?: string;
}

/**
 * Hidden-vote mini card back: a single SVG keeps the card chrome and crown
 * locked together while the status wrapper's bounce animation transforms it.
 */
export const CardBack: React.FC<CardBackProps> = ({ className }) => (
  <svg
    viewBox="0 0 40 60"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect
      x="1"
      y="1"
      width="38"
      height="58"
      rx="6"
      style={{ fill: 'var(--surface)', stroke: 'var(--accent)' }}
      strokeWidth="2"
    />
    <g transform="translate(-4.725 3.9525) scale(1.15)">
      <CrownPaths />
    </g>
  </svg>
);
