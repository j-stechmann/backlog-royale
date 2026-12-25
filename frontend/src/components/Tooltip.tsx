import React from 'react';

interface TooltipSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  arrow?: 'top' | 'bottom';
  arrowClassName?: string;
}

export const TooltipSurface: React.FC<TooltipSurfaceProps> = ({
  arrow,
  arrowClassName,
  className = '',
  children,
  ...props
}) => (
  <div
    {...props}
    className={`border border-line bg-surface-3 text-content shadow-xl ${className}`.trim()}
  >
    {children}
    {arrow && (
      <div
        aria-hidden="true"
        className={
          arrowClassName ??
          `absolute left-1/2 -translate-x-1/2 border-8 border-transparent ${
            arrow === 'top'
              ? 'bottom-full border-b-surface-3'
              : 'top-full border-t-surface-3'
          }`
        }
      />
    )}
  </div>
);
