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
  maxHeight?: number;
  paddingTop?: number;
  paddingBottom?: number;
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

      // scrollHeight is the unclamped height when maxHeight is applied.
      const contentHeight = Math.max(c.height, content.scrollHeight);
      const above = a.top - gap - contentHeight;
      // An above placement ends at `a.top - gap`, which is below the viewport
      // bottom whenever the anchor is visible; only the top gutter matters.
      const fitsAbove = above >= edge;

      // Below content starts at a.bottom + gap, shifted down if needed to clear the
      // top gutter. Keep the layer anchored at a.bottom and absorb the clearance into
      // paddingTop so the hover bridge stays contiguous with the trigger.
      const belowContentTop = Math.max(a.bottom + gap, edge);
      const belowPaddingTop = belowContentTop - a.bottom;
      const fitsBelow = belowContentTop + contentHeight <= viewportHeight - edge;

      let top: number;
      let placement: 'above' | 'below';
      let maxHeight: number | undefined;
      let paddingTop: number | undefined;
      let paddingBottom: number | undefined;

      if (fitsAbove) {
        placement = 'above';
        top = above;
        paddingBottom = gap;
      } else if (fitsBelow) {
        placement = 'below';
        top = a.bottom;
        paddingTop = belowPaddingTop;
      } else {
        // Neither side fits: pick the roomier side, keep clear of the anchor,
        // and clamp the content height so it scrolls instead of covering the trigger.
        const spaceAbove = Math.max(0, a.top - gap - edge);
        const spaceBelow = Math.max(0, viewportHeight - edge - belowContentTop);
        if (spaceAbove >= spaceBelow) {
          placement = 'above';
          maxHeight = spaceAbove;
          top = a.top - gap - maxHeight;
          paddingBottom = gap;
        } else {
          placement = 'below';
          maxHeight = spaceBelow;
          top = a.bottom;
          paddingTop = belowPaddingTop;
        }
      }

      const prev = lastPositionRef.current;
      if (
        !prev ||
        prev.top !== top ||
        prev.left !== left ||
        prev.placement !== placement ||
        prev.maxHeight !== maxHeight ||
        prev.paddingTop !== paddingTop ||
        prev.paddingBottom !== paddingBottom
      ) {
        const next = { top, left, placement, maxHeight, paddingTop, paddingBottom };
        lastPositionRef.current = next;
        setPosition(next);
      }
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
        paddingTop: position?.paddingTop,
        paddingBottom: position?.paddingBottom,
        visibility: position ? 'visible' : 'hidden',
      }}
    >
      <div
        ref={contentRef}
        style={{
          maxHeight: position?.maxHeight,
          overflowY: position?.maxHeight === undefined ? undefined : 'auto',
        }}
      >
        {children}
      </div>
    </div>,
    document.body
  );
};
