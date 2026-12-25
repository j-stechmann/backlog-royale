import React, { useEffect, useId, useRef, useState } from 'react';
import { Ban, CircleHelp } from 'lucide-react';
import { TooltipSurface } from './Tooltip';

const isHoverPointer = (event: React.PointerEvent) =>
  event.pointerType !== 'touch' && event.pointerType !== 'pen';

export const CardGuide: React.FC = () => {
  const [open, setOpen] = useState(false);
  const hoveredRef = useRef(false);
  const focusedRef = useRef(false);
  const pinnedRef = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const tooltipId = useId();

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      pinnedRef.current = false;
      setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      pinnedRef.current = false;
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
    if (!pinnedRef.current && !focusedRef.current) setOpen(false);
  };

  const handleFocus = () => {
    focusedRef.current = true;
    setOpen(true);
  };

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (rootRef.current?.contains(event.relatedTarget as Node | null)) return;
    focusedRef.current = false;
    pinnedRef.current = false;
    if (!hoveredRef.current) setOpen(false);
  };

  const handleClick = () => {
    const nextPinned = !pinnedRef.current;
    pinnedRef.current = nextPinned;
    setOpen(nextPinned || hoveredRef.current);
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
        type="button"
        aria-label="Card guide"
        aria-expanded={open}
        aria-controls={tooltipId}
        aria-describedby={tooltipId}
        onClick={handleClick}
        className="relative inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-muted before:absolute before:-inset-0.5 before:content-[''] transition-colors hover:text-accent-text focus-visible:text-accent-text focus-visible:ring-2 focus-visible:ring-accent-text"
      >
        <CircleHelp size={14} strokeWidth={2.25} aria-hidden="true" />
      </button>

      <div
        className="absolute right-0 top-full z-20 w-72 max-w-[calc(100vw-4rem)] pt-3 sm:right-auto sm:left-1/2 sm:-translate-x-1/2"
        hidden={!open}
      >
        <TooltipSurface
          id={tooltipId}
          role="tooltip"
          arrow="top"
          arrowClassName="absolute bottom-full right-0.5 border-8 border-transparent border-b-surface-3 sm:right-auto sm:left-1/2 sm:-translate-x-1/2"
          className="rounded-xl px-4 py-3 text-left text-sm leading-relaxed"
        >
          <p>Choose a number of points for the given story.</p>
          <p className="mt-1.5">
            If you're unable to give an estimate due to a lack of information, select ?.
          </p>
          <p className="mt-1.5">
            If you wish to abstain from voting for any reason, select{' '}
            <Ban
              className="inline-block h-[1em] w-[1em] align-[-0.125em]"
              strokeWidth={2.5}
              aria-hidden="true"
            />
            <span className="sr-only">abstain</span>.
          </p>
        </TooltipSurface>
      </div>
    </div>
  );
};
