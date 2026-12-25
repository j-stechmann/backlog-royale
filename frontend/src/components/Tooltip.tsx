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
  onPointerEnter?: React.PointerEventHandler<HTMLDivElement>;
  onPointerLeave?: React.PointerEventHandler<HTMLDivElement>;
}

// Matches the main content gutters (px-4 / sm:px-6 / lg:px-8).
const gutterForViewport = (width: number) => (width >= 1024 ? 32 : width >= 640 ? 24 : 16);

export const TooltipLayer: React.FC<TooltipLayerProps> = ({
  open,
  anchorRef,
  children,
  gap = 8,
  margin,
  onPointerEnter,
  onPointerLeave,
}) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    placement: 'above' | 'below';
  } | null>(null);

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
      const edge = margin ?? gutterForViewport(viewportWidth);

      const maxLeft = Math.max(edge, viewportWidth - c.width - edge);
      const left = Math.min(
        Math.max(a.left + a.width / 2 - c.width / 2, edge),
        maxLeft
      );

      const above = a.top - gap - c.height;
      const below = a.bottom + gap;
      const fitsAbove = above >= edge;
      const fitsBelow = below + c.height <= viewportHeight - edge;
      let top: number;
      let placement: 'above' | 'below';

      if (fitsAbove) {
        placement = 'above';
        top = above;
      } else if (fitsBelow) {
        placement = 'below';
        top = a.bottom;
      } else {
        const spaceAbove = a.top - edge;
        const spaceBelow = viewportHeight - a.bottom - edge;
        if (spaceAbove >= spaceBelow) {
          placement = 'above';
          top = Math.max(edge, above);
        } else {
          placement = 'below';
          top = Math.max(edge, viewportHeight - edge - c.height - gap);
        }
      }

      setPosition((prev) =>
        prev && prev.top === top && prev.left === left && prev.placement === placement
          ? prev
          : { top, left, placement }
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
      data-tooltip-layer=""
      className="fixed z-50"
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      style={{
        top: position?.top ?? 0,
        left: position?.left ?? 0,
        paddingTop: position?.placement === 'below' ? gap : undefined,
        paddingBottom: position?.placement === 'above' ? gap : undefined,
        visibility: position ? 'visible' : 'hidden',
      }}
    >
      <div ref={contentRef}>{children}</div>
    </div>,
    document.body
  );
};
