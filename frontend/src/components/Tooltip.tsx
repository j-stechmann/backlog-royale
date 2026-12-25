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
  onDismiss?: () => void;
  onPointerEnter?: React.PointerEventHandler<HTMLDivElement>;
  onPointerLeave?: React.PointerEventHandler<HTMLDivElement>;
}

interface TooltipPosition {
  top: number;
  left: number;
  placement: 'above' | 'below';
}

// Matches the main content gutters (px-4 / sm:px-6 / lg:px-8).
const gutterForViewport = (width: number) => (width >= 1024 ? 32 : width >= 640 ? 24 : 16);

export const TooltipLayer: React.FC<TooltipLayerProps> = ({
  open,
  anchorRef,
  children,
  gap = 8,
  margin,
  onDismiss,
  onPointerEnter,
  onPointerLeave,
}) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const dismissRef = useRef(onDismiss);
  const lastPositionRef = useRef<TooltipPosition | null>(null);
  const [position, setPosition] = useState<TooltipPosition | null>(null);

  useLayoutEffect(() => {
    dismissRef.current = onDismiss;
  });

  useLayoutEffect(() => {
    if (!open) return;

    let dismissed = false;
    let frame: number | null = null;

    const update = () => {
      if (dismissed) return;

      const anchor = anchorRef.current;
      const content = contentRef.current;
      if (!anchor || !content) return;

      const a = anchor.getBoundingClientRect();
      const c = content.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      if (
        a.bottom < 0 ||
        a.top > viewportHeight ||
        a.right < 0 ||
        a.left > viewportWidth
      ) {
        dismissed = true;
        dismissRef.current?.();
        return;
      }

      const edge = margin ?? gutterForViewport(viewportWidth);

      const maxLeft = Math.max(edge, viewportWidth - c.width - edge);
      const left = Math.min(
        Math.max(a.left + a.width / 2 - c.width / 2, edge),
        maxLeft
      );

      const above = a.top - gap - c.height;
      const below = a.bottom + gap;
      const fitsAbove = above >= edge && above + c.height <= viewportHeight - edge;
      const fitsBelow = below >= edge && below + c.height <= viewportHeight - edge;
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

      const prev = lastPositionRef.current;
      if (
        !prev ||
        prev.top !== top ||
        prev.left !== left ||
        prev.placement !== placement
      ) {
        const next = { top, left, placement };
        lastPositionRef.current = next;
        setPosition(next);
      }
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    document.addEventListener('scroll', update, true);

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(update);
      if (contentRef.current) observer.observe(contentRef.current);
      if (anchorRef.current) observer.observe(anchorRef.current);
    }

    const scheduleFrame = () => {
      if (typeof requestAnimationFrame !== 'function' || dismissed) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        update();
        scheduleFrame();
      });
    };
    scheduleFrame();

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      document.removeEventListener('scroll', update, true);
      if (frame !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(frame);
      }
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
