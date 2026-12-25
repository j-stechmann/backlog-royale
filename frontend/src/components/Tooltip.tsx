import React from 'react';

type TooltipSurfaceProps = React.HTMLAttributes<HTMLDivElement>;

export const TooltipSurface: React.FC<TooltipSurfaceProps> = ({
  className = '',
  children,
  ...props
}) => (
  <div
    {...props}
    className={`border border-line bg-surface-3 text-content shadow-xl ${className}`.trim()}
  >
    {children}
  </div>
);
