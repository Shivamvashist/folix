'use client';

import { motion, useReducedMotion, useSpring } from 'motion/react';
import type { ComponentProps, CSSProperties, PointerEvent, ReactNode } from 'react';

import { pigment } from './style';

/** One paper shape in a scene. Sizes are percentages; `depth` is how far it slides, in pixels. */
type Layer = {
  box: CSSProperties;
  radius: string;
  /** How much accent is in the plaster, as a percentage. */
  tint: number;
  depth: number;
};

const ROUND = '50%';
const ARCH = '999px 999px 0 0';

/** The scenes, back to front. A project takes one by its place in the list. */
const SCENES: readonly { layers: readonly Layer[]; ball: CSSProperties }[] = [
  {
    // Hills under a low disc
    layers: [
      { box: { left: '54%', top: '20%', width: '24%', aspectRatio: '1' }, radius: ROUND, tint: 85, depth: 4 },
      {
        box: { left: '-14%', bottom: '-42%', width: '92%', height: '92%' },
        radius: ROUND,
        tint: 16,
        depth: 9,
      },
      {
        box: { right: '-24%', bottom: '-52%', width: '104%', height: '88%' },
        radius: ROUND,
        tint: 38,
        depth: 17,
      },
    ],
    ball: { left: '24%', bottom: '11%' },
  },
  {
    // A doorway inside a doorway
    layers: [
      { box: { left: '14%', bottom: 0, width: '72%', height: '80%' }, radius: ARCH, tint: 12, depth: 4 },
      { box: { left: '25%', bottom: 0, width: '50%', height: '61%' }, radius: ARCH, tint: 30, depth: 10 },
      { box: { left: '37%', bottom: 0, width: '26%', height: '40%' }, radius: ARCH, tint: 72, depth: 17 },
    ],
    ball: { left: '70%', bottom: '11%' },
  },
  {
    // Steps going down
    layers: [
      {
        box: { left: '-4%', bottom: 0, width: '42%', height: '68%' },
        radius: '0 1rem 0 0',
        tint: 14,
        depth: 4,
      },
      {
        box: { left: '-4%', bottom: 0, width: '68%', height: '47%' },
        radius: '0 1rem 0 0',
        tint: 32,
        depth: 9,
      },
      {
        box: { left: '-4%', bottom: 0, width: '92%', height: '27%' },
        radius: '0 1rem 0 0',
        tint: 58,
        depth: 15,
      },
    ],
    ball: { left: '70%', bottom: '27%' },
  },
  {
    // Three moons, one behind the other
    layers: [
      {
        box: { left: '12%', top: '10%', height: '78%', aspectRatio: '1' },
        radius: ROUND,
        tint: 14,
        depth: 4,
      },
      {
        box: { left: '36%', top: '26%', height: '56%', aspectRatio: '1' },
        radius: ROUND,
        tint: 34,
        depth: 10,
      },
      {
        box: { left: '60%', top: '44%', height: '32%', aspectRatio: '1' },
        radius: ROUND,
        tint: 78,
        depth: 18,
      },
    ],
    ball: { left: '20%', bottom: '11%' },
  },
];

const OPENINGS = [
  '50% 50% 1.75rem 1.75rem / 62% 62% 1.75rem 1.75rem',
  '1.75rem',
  '1.75rem 50% 1.75rem 1.75rem / 1.75rem 62% 1.75rem 1.75rem',
  '50% 1.75rem 1.75rem 1.75rem / 62% 1.75rem 1.75rem 1.75rem',
] as const;

type DioramaProps = {
  /** Which scene and opening, by position in a list. */
  index: number;
  className?: string;
  isStill?: boolean;
  /** Stands on the ledge, in front of the scene. */
  children?: ReactNode;
};

/**
 * A niche cut into the wall with layers of tinted paper inside. The layers slide against each
 * other as the pointer moves, near ones further, which is what makes it look deep.
 */
export function Diorama({ index, className = '', isStill = false, children }: DioramaProps) {
  const shouldReduceMotion = useReducedMotion();
  const x = useSpring(0, { stiffness: 90, damping: 16 });
  const y = useSpring(0, { stiffness: 90, damping: 16 });
  const scene = SCENES[index % SCENES.length] ?? SCENES[0];
  const opening = OPENINGS[index % OPENINGS.length];
  if (!scene) return null;

  function handleMove(event: PointerEvent<HTMLElement>) {
    if (isStill || shouldReduceMotion || event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    x.set(((event.clientX - box.left) / box.width - 0.5) * -2);
    y.set(((event.clientY - box.top) / box.height - 0.5) * -2);
  }

  function handleLeave() {
    x.set(0);
    y.set(0);
  }

  const look = { '--px': x, '--py': y, borderRadius: opening };

  return (
    <motion.div
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={look as ComponentProps<typeof motion.div>['style']}
      className={`group/scene relative ${className}`}
    >
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-[inherit] bg-(--hollow)">
        {scene.layers.map((layer, at) => (
          <span
            key={at}
            className="absolute shadow-[calc(var(--lx)*7px)_calc(var(--ly)*6px)_14px_oklch(0.36_0.05_45/0.2),inset_calc(var(--lx)*1px)_1px_0_oklch(1_0_0/0.5)]"
            style={{
              ...layer.box,
              borderRadius: layer.radius,
              background: pigment(layer.tint),
              translate: `calc(var(--px) * ${layer.depth}px) calc(var(--py) * ${layer.depth / 2}px)`,
            }}
          />
        ))}
        {children ? null : (
          <span className="absolute w-[7%]" style={scene.ball}>
            <span className="block aspect-square w-full rounded-full bg-(--t-accent) shadow-[inset_calc(var(--lx)*3px)_3px_4px_oklch(1_0_0/0.5),inset_calc(var(--lx)*-3px)_-3px_5px_oklch(0.3_0.06_50/0.25),calc(var(--lx)*6px)_4px_6px_oklch(0.36_0.05_45/0.3)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.8,0.5,1)] group-hover/scene:-translate-y-[130%] motion-reduce:transform-none" />
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 h-[11%] bg-(--lit) shadow-[0_-1px_0_oklch(1_0_0/0.8),0_-6px_14px_oklch(0.36_0.05_45/0.12)]" />
        <span className="absolute inset-0 rounded-[inherit] shadow-(--carve)" />
      </div>
      {children}
    </motion.div>
  );
}
