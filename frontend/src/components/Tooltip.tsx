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
  /** Identifies which surface owns this portalled layer (empty for the live app). */
  layerOwner?: string;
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

// The viewport opts into `viewport-fit=cover`, so keep the layer clear of the
// notch/rounded corners and home indicator as well as the visual gutters.
const readSafeAreaInsets = () => {
  const insets = { top: 0, right: 0, bottom: 0, left: 0 };
  if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
    return insets;
  }
  const styles = window.getComputedStyle(document.documentElement);
  const read = (name: string) => {
    const value = parseFloat(styles.getPropertyValue(name));
    return Number.isFinite(value) ? value : 0;
  };
  insets.top = read('--safe-area-inset-top');
  insets.right = read('--safe-area-inset-right');
  insets.bottom = read('--safe-area-inset-bottom');
  insets.left = read('--safe-area-inset-left');
  return insets;
};

export const TooltipLayer: React.FC<TooltipLayerProps> = ({
  open,
  anchorRef,
  children,
  gap = 8,
  margin,
  layerOwner = '',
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
      const safe = readSafeAreaInsets();
      const leftEdge = edge + safe.left;
      const rightEdge = edge + safe.right;
      const topEdge = edge + safe.top;
      const bottomEdge = edge + safe.bottom;

      const maxLeft = Math.max(leftEdge, viewportWidth - c.width - rightEdge);
      const left = Math.min(
        Math.max(a.left + a.width / 2 - c.width / 2, leftEdge),
        maxLeft
      );

      // scrollHeight is the unclamped height when maxHeight is applied.
      const contentHeight = Math.max(c.height, content.scrollHeight);
      const above = a.top - gap - contentHeight;
      // An above placement ends at `a.top - gap`, which is below the viewport
      // bottom whenever the anchor is visible; only the top gutter matters.
      const fitsAbove = above >= topEdge;

      // Below content starts at a.bottom + gap, shifted down if needed to clear the
      // top gutter. Keep the layer anchored at a.bottom and absorb the clearance into
      // paddingTop so the hover bridge stays contiguous with the trigger.
      const belowContentTop = Math.max(a.bottom + gap, topEdge);
      const belowPaddingTop = belowContentTop - a.bottom;
      const fitsBelow = belowContentTop + contentHeight <= viewportHeight - bottomEdge;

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
        const spaceAbove = Math.max(0, a.top - gap - topEdge);
        const spaceBelow = Math.max(0, viewportHeight - bottomEdge - belowContentTop);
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
      data-tooltip-layer={layerOwner}
      className="fixed z-50"
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      style={{
        top: position?.top ?? 0,
        left: position?.left ?? 0,
        paddingTop: position?.paddingTop,
        paddingBottom: position?.paddingBottom,
        visibility: position ? 'visible' : 'hidden',
        // Radix modals set pointer-events: none on body; keep this portaled
        // layer interactive so hover/click handlers and outside-click guards
        // see events aimed at the tooltip rather than the dialog underneath.
        pointerEvents: 'auto',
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
