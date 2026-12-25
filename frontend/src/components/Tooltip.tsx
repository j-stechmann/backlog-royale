import React from 'react';

interface TooltipSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  withArrow?: boolean;
}

export const TooltipSurface: React.FC<TooltipSurfaceProps> = ({
  withArrow = false,
  className = '',
  children,
  ...props
}) => (
  <div
    {...props}
    className={`border border-line bg-surface-3 text-content shadow-xl ${className}`.trim()}
  >
    {children}
    {withArrow && (
      <div
        aria-hidden="true"
        className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-surface-3"
      />
    )}
  </div>
);
