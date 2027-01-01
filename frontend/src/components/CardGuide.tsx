import React, { useEffect, useId, useRef, useState } from 'react';
import { CircleHelp } from 'lucide-react';
import { TooltipLayer, TooltipSurface } from './Tooltip';

const isHoverPointer = (event: React.PointerEvent) =>
  event.pointerType !== 'touch' && event.pointerType !== 'pen';

interface CardGuideProps {
  /** Passed through to the portalled tooltip layer so modal owners can scope it. */
  tooltipOwner?: string;
}

export const CardGuide: React.FC<CardGuideProps> = ({ tooltipOwner }) => {
  const [open, setOpen] = useState(false);
  const hoveredRef = useRef(false);
  const focusedRef = useRef(false);
  const pinnedRef = useRef(false);
  const tooltipHoveredRef = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tooltipId = useId();

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && rootRef.current?.contains(target)) return;
      if (target instanceof Element && target.closest('[data-tooltip-layer]') !== null) {
        return;
      }
      pinnedRef.current = false;
      tooltipHoveredRef.current = false;
      setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      pinnedRef.current = false;
      tooltipHoveredRef.current = false;
      setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handlePointerEnter = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isHoverPointer(event)) return;
    hoveredRef.current = true;
    setOpen(true);
  };

  const handlePointerLeave = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isHoverPointer(event)) return;
    hoveredRef.current = false;
    const enteringTooltip =
      event.relatedTarget instanceof Element &&
      event.relatedTarget.closest('[data-tooltip-layer]') !== null;
    if (enteringTooltip) return;
    if (!pinnedRef.current && !focusedRef.current && !tooltipHoveredRef.current) {
      setOpen(false);
    }
  };

  const handleTooltipPointerEnter = () => {
    tooltipHoveredRef.current = true;
  };

  const handleTooltipPointerLeave = (event: React.PointerEvent<HTMLDivElement>) => {
    tooltipHoveredRef.current = false;
    const enteringRoot =
      event.relatedTarget instanceof Node && rootRef.current?.contains(event.relatedTarget);
    if (enteringRoot) return;
    if (!pinnedRef.current && !focusedRef.current && !hoveredRef.current) setOpen(false);
  };

  const handleFocus = () => {
    focusedRef.current = true;
    setOpen(true);
  };

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (rootRef.current?.contains(event.relatedTarget as Node | null)) return;
    focusedRef.current = false;
    pinnedRef.current = false;
    if (!hoveredRef.current && !tooltipHoveredRef.current) setOpen(false);
  };

  const handleClick = () => {
    if (pinnedRef.current) {
      pinnedRef.current = false;
      tooltipHoveredRef.current = false;
      setOpen(false);
      return;
    }
    pinnedRef.current = true;
    setOpen(true);
  };

  const handleDismiss = () => {
    pinnedRef.current = false;
    tooltipHoveredRef.current = false;
    setOpen(false);
  };

  return (
    <div
      ref={rootRef}
      className="relative inline-flex shrink-0"
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label="Card guide"
        aria-describedby={open ? tooltipId : undefined}
        onClick={handleClick}
        className="relative inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-muted before:absolute before:-inset-0.5 before:content-[''] transition-colors hover:text-accent-text focus-visible:text-accent-text focus-visible:ring-2 focus-visible:ring-accent-text"
      >
        <CircleHelp size={14} strokeWidth={2.25} aria-hidden="true" />
      </button>

      <TooltipLayer
        open={open}
        anchorRef={triggerRef}
        layerOwner={tooltipOwner}
        onDismiss={handleDismiss}
        onPointerEnter={handleTooltipPointerEnter}
        onPointerLeave={handleTooltipPointerLeave}
      >
        <TooltipSurface
          id={tooltipId}
          role="tooltip"
          className="w-72 max-w-[min(100%,calc(100vw-4rem))] rounded-xl px-4 py-3 text-left text-sm leading-relaxed"
        >
          <p>- Choose your estimated amount of story points by clicking a number.</p>
          <p className="mt-1.5">
            - if you wish to ask a question or think something should be explained, choose
            ?.
          </p>
          <p className="mt-1.5">- if you wish to abstain from voting, choose ⊘.</p>
          <p className="mt-1.5">
            - you may change your vote until the results are revealed.
          </p>
        </TooltipSurface>
      </TooltipLayer>
    </div>
  );
};
