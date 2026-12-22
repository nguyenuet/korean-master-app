import { useEffect, useRef, useState, type ReactNode } from 'react';

type Side = 'left' | 'right';

const THRESHOLD = 80;

/**
 * A card that can be thrown left or right with a finger or the mouse. Vertical scrolling still works.
 * Give it a new `key` for every card.
 */
export function SwipeCard({
  labels,
  staysOn,
  onSwipe,
  onTap,
  children,
}: {
  /** Shown on the card while it is dragged to that side */
  labels: Record<Side, string>;
  /** This side does not take the card away, it slides back */
  staysOn?: Side;
  onSwipe: (side: Side) => void;
  onTap: () => void;
  children: ReactNode;
}) {
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const from = useRef<number | null>(null);
  const moved = useRef(false);
  const gone = useRef(false);
  const tap = useRef<number>();

  useEffect(() => () => clearTimeout(tap.current), []);

  const release = () => {
    if (from.current === null) return;
    from.current = null;
    setDragging(false);
    if (Math.abs(x) < THRESHOLD) return setX(0);
    const side: Side = x < 0 ? 'left' : 'right';
    if (side === staysOn) {
      setX(0);
      return onSwipe(side);
    }
    gone.current = true;
    setX(side === 'left' ? -window.innerWidth : window.innerWidth);
    setTimeout(() => onSwipe(side), 180);
  };

  const side: Side = x < 0 ? 'left' : 'right';
  return (
    <div
      data-leaving={gone.current || undefined}
      onPointerDown={(e) => {
        if (gone.current || e.button !== 0) return;
        from.current = e.clientX;
        moved.current = false;
        clearTimeout(tap.current);
      }}
      onPointerMove={(e) => {
        if (from.current === null) return;
        const dx = e.clientX - from.current;
        if (!moved.current && Math.abs(dx) < 8) return;
        if (!moved.current) e.currentTarget.setPointerCapture(e.pointerId); // not on a plain tap: buttons inside need their click
        moved.current = true;
        setDragging(true);
        setX(dx);
      }}
      onPointerUp={(e) => {
        // Right after a swipe the browser sometimes sends no click for a tap
        if (from.current !== null && !moved.current && !(e.target as HTMLElement).closest('button')) tap.current = window.setTimeout(onTap, 100);
        release();
      }}
      onPointerCancel={() => {
        from.current = null;
        setDragging(false);
        setX(0);
      }}
      onClick={() => {
        clearTimeout(tap.current);
        if (!moved.current) onTap();
      }}
      className={`relative flex min-h-[400px] cursor-grab touch-pan-y select-none flex-col items-center justify-center rounded-[28px] bg-accent-soft p-6 text-center active:cursor-grabbing sm:p-10 ${
        dragging ? '' : 'transition-transform duration-200 ease-out'
      }`}
      style={{ transform: x ? `translateX(${x}px) rotate(${Math.max(-12, Math.min(12, x / 25))}deg)` : undefined }}
      aria-live="polite"
    >
      {x !== 0 && (
        <span
          aria-hidden="true"
          className={`absolute top-5 rounded-full px-4 py-1.5 text-base font-bold text-white ${side === 'left' ? 'right-5 bg-bad' : 'left-5 bg-good'}`}
          style={{ opacity: Math.min(1, Math.abs(x) / THRESHOLD) }}
        >
          {labels[side]}
        </span>
      )}
      {children}
    </div>
  );
}
