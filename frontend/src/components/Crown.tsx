import React from 'react';

interface CrownPathsProps {
  muted?: boolean;
}

export const CrownPaths: React.FC<CrownPathsProps> = ({ muted = false }) => {
  const stroke = muted ? 'var(--muted)' : '#92400E';
  const bodyFill = muted ? 'var(--surface-3)' : '#FBBF24';
  const finialFill = muted ? 'var(--surface)' : '#FDE68A';
  const bandFill = muted ? 'var(--surface-3)' : '#F59E0B';
  const sideJewelFill = muted ? 'var(--muted)' : '#2563EB';
  const centerJewelFill = muted ? 'var(--muted)' : '#EF4444';

  return (
    <>
      {/* Crown body */}
      <path
        d="M13 28.5L11 17.5L17.5 22L21.5 14.5L25.5 22L32 17.5L30 28.5Z"
        fill={bodyFill}
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Crown finials */}
      <circle cx="11" cy="17.5" r="1.7" fill={finialFill} stroke={stroke} strokeWidth="1.2" />
      <circle cx="21.5" cy="14.5" r="1.7" fill={finialFill} stroke={stroke} strokeWidth="1.2" />
      <circle cx="32" cy="17.5" r="1.7" fill={finialFill} stroke={stroke} strokeWidth="1.2" />

      {/* Crown band */}
      <rect
        x="12.5"
        y="28"
        width="18"
        height="4.5"
        rx="1.5"
        fill={bandFill}
        stroke={stroke}
        strokeWidth="1.2"
      />

      {/* Jewels */}
      <circle cx="21.5" cy="30.25" r="1.35" fill={centerJewelFill} />
      <circle cx="16.25" cy="30.25" r="1" fill={sideJewelFill} />
      <circle cx="26.75" cy="30.25" r="1" fill={sideJewelFill} />
    </>
  );
};
