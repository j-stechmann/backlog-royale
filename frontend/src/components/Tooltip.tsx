import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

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

interface TooltipLayerProps {
  open: boolean;
  anchorRef: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
  gap?: number;
  margin?: number;
}

export const TooltipLayer: React.FC<TooltipLayerProps> = ({
  open,
  anchorRef,
  children,
  gap = 8,
  margin = 8,
}) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    if (!open) return;

    const update = () => {
      const anchor = anchorRef.current;
      const content = contentRef.current;
      if (!anchor || !content) return;

      const a = anchor.getBoundingClientRect();
      const c = content.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      const maxLeft = Math.max(margin, viewportWidth - c.width - margin);
      const left = Math.min(
        Math.max(a.left + a.width / 2 - c.width / 2, margin),
        maxLeft
      );

      const above = a.top - gap - c.height;
      const below = a.bottom + gap;
      const fitsAbove = above >= margin;
      const fitsBelow = below + c.height <= viewportHeight - margin;
      let top: number;
      if (fitsAbove) {
        top = above;
      } else if (fitsBelow) {
        top = below;
      } else {
        const spaceAbove = a.top - margin;
        const spaceBelow = viewportHeight - a.bottom - margin;
        top =
          spaceAbove >= spaceBelow
            ? margin
            : Math.max(margin, viewportHeight - c.height - margin);
      }

      setPosition((prev) =>
        prev && prev.top === top && prev.left === left ? prev : { top, left }
      );
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(update);
      if (contentRef.current) observer.observe(contentRef.current);
      if (anchorRef.current) observer.observe(anchorRef.current);
    }

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      observer?.disconnect();
    };
  }, [open, anchorRef, gap, margin]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={contentRef}
      className="pointer-events-none fixed z-50"
      style={{
        top: position?.top ?? 0,
        left: position?.left ?? 0,
        visibility: position ? 'visible' : 'hidden',
      }}
    >
      {children}
    </div>,
    document.body
  );
};
