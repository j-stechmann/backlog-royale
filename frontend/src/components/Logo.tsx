import React from 'react';
import { CrownPaths } from './Crown';

interface LogoProps {
  className?: string;
  size?: number;
}

export const Logo: React.FC<LogoProps> = ({ className, size = 32 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Second card tucked under the main card */}
      <rect
        x="12"
        y="8"
        width="29"
        height="38"
        rx="4.5"
        style={{ fill: 'var(--accent-soft)', stroke: 'var(--accent)', strokeOpacity: 0.35 }}
        strokeWidth="1.5"
      />

      {/* Main card back */}
      <rect
        x="7"
        y="4"
        width="29"
        height="38"
        rx="4.5"
        style={{ fill: 'var(--surface)', stroke: 'var(--accent)' }}
        strokeWidth="2.5"
      />

      {/* Crown only */}
      <CrownPaths />
    </svg>
  );
};
