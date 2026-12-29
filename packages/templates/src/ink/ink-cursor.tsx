'use client';

import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';

import { INK_FILL } from './style';

/** Elements that make the cursor grow. One with `data-ink` also names what a click does. */
const TARGETS = 'a, button, [data-ink]';

/**
 * Ink's cursor: a drop of ink that follows the pointer, and a ring that trails it on a softer
 * spring. Over a link or button the ring swells and, where the element says so, names the
 * action ("open", "copy", "draw"). Only for a mouse, never for touch or reduced motion, and
 * never in the editor, where the text cursor matters. The native cursor is hidden only while
 * this one is live, so nothing is ever without a pointer.
 */
export function InkCursor() {
  const prefersReducedMotion = useReducedMotion();
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [isLive, setLive] = useState(false);
  const [isInside, setInside] = useState(false);
  const [isPressed, setPressed] = useState(false);
  const [target, setTarget] = useState<{ label: string | null } | null>(null);
  const x = useMotionValue(-80);
  const y = useMotionValue(-80);
  const dotX = useSpring(x, { stiffness: 900, damping: 50, mass: 0.3 });
  const dotY = useSpring(y, { stiffness: 900, damping: 50, mass: 0.3 });
  const ringX = useSpring(x, { stiffness: 210, damping: 24, mass: 0.6 });
  const ringY = useSpring(y, { stiffness: 210, damping: 24, mass: 0.6 });

  useEffect(() => {
    if (!host || prefersReducedMotion !== false) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!finePointer.matches) return;
    const root = host;

    let last = { x: 0, y: 0 };
    // Coordinates inside the host, corrected for any scale (the template gallery shrinks pages).
    function place() {
      const rect = root.getBoundingClientRect();
      const scale = root.offsetWidth > 0 ? rect.width / root.offsetWidth : 1;
      x.set((last.x - rect.left) / scale);
      y.set((last.y - rect.top) / scale);
    }
    function handleMove(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return;
      last = { x: event.clientX, y: event.clientY };
      place();
      // Over a field the browser's own text cursor is the better one.
      setInside(!(event.target instanceof Element && event.target.closest('input, textarea')));
      const element = event.target instanceof Element ? event.target.closest(TARGETS) : null;
      setTarget((current) => {
        if (!element || !root.contains(element)) return current === null ? current : null;
        const label = element.getAttribute('data-ink');
        return current?.label === label ? current : { label };
      });
    }
    const handleLeave = () => setInside(false);
    const handleDown = () => setPressed(true);
    const handleUp = () => setPressed(false);

    root.setAttribute('data-ink-cursor', '');
    setLive(true);
    root.addEventListener('pointermove', handleMove);
    // The page moves under a mouse that stands still.
    window.addEventListener('scroll', place, { passive: true });
    root.addEventListener('pointerleave', handleLeave);
    root.addEventListener('pointerdown', handleDown);
    window.addEventListener('pointerup', handleUp);
    return () => {
      root.removeAttribute('data-ink-cursor');
      setLive(false);
      root.removeEventListener('pointermove', handleMove);
      window.removeEventListener('scroll', place);
      root.removeEventListener('pointerleave', handleLeave);
      root.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [host, prefersReducedMotion, x, y]);

  // A stable callback ref, so the host is found once and not on every render.
  const attach = useCallback(
    (element: HTMLSpanElement | null) => setHost(element?.parentElement ?? null),
    [],
  );
  const isHovering = target !== null;

  return (
    <span aria-hidden="true" ref={attach} className="pointer-events-none absolute inset-0 z-50 overflow-clip">
      {isLive ? (
        <motion.span
          animate={{ opacity: isInside ? 1 : 0 }}
          transition={{ duration: 0.2 }}
          className="absolute inset-0"
        >
          <motion.span
            style={{ x: ringX, y: ringY }}
            className="absolute top-0 left-0 flex items-center justify-center"
          >
            <motion.span
              animate={{
                width: isHovering ? (target.label ? 64 : 44) : 30,
                height: isHovering ? (target.label ? 64 : 44) : 30,
                scale: isPressed ? 0.86 : 1,
              }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className={`flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[oklch(0.21_0.014_60/0.5)] ${
                isHovering
                  ? target.label
                    ? 'border-transparent bg-(--t-accent) text-(--t-on-accent)'
                    : 'bg-[color-mix(in_oklch,var(--t-accent)_30%,transparent)]'
                  : ''
              }`}
            >
              <AnimatePresence>
                {target?.label ? (
                  <motion.span
                    key={target.label}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="font-ink text-[0.95rem] font-medium italic"
                  >
                    {target.label}
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </motion.span>
          </motion.span>
          <motion.span
            style={{ x: dotX, y: dotY }}
            animate={{ scale: isHovering ? 0 : isPressed ? 1.6 : 1 }}
            className={`absolute -top-1 -left-1 size-2 rounded-full ${INK_FILL}`}
          />
        </motion.span>
      ) : null}
    </span>
  );
}
