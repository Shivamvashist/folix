'use client';

import { useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';

import { type ClothView, createClothView } from './cloth-view';
import { type Recipe, weaveFor } from './patterns';
import { createPalette } from './yarn';

export type ClothProps = {
  recipe: Recipe;
  /** The owner's accent, as a CSS colour. */
  accent: string;
  /** Thread width in CSS pixels. */
  pitch: number;
  /** Size of the teeth cut along the edges, in CSS pixels. */
  pinked?: number;
  /** How much it rolls in the light: 1 for a flat piece, more for a hanging one. */
  drape?: number;
  /** The stripe to bring forward, or null for all of them. */
  lit?: number | null;
  /** Seconds to weave it, and to wait before the first time. */
  seconds?: number;
  delay?: number;
  isPressable?: boolean;
  isStill?: boolean;
  className?: string;
};

/**
 * A piece of cloth. It is woven the first time it is seen, and woven again, line by line, when
 * its recipe changes. A picture for sighted visitors only: what it stands for is always written
 * next to it.
 */
export function Cloth({
  recipe,
  accent,
  pitch,
  pinked = 0,
  drape = 1,
  lit = null,
  seconds = 0.8,
  delay = 0,
  isPressable = false,
  isStill = false,
  className,
}: ClothProps) {
  const shouldReduceMotion = useReducedMotion();
  const isCalm = isStill || Boolean(shouldReduceMotion);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<ClothView | null>(null);
  const { kind, stripes } = recipe;
  const sett = stripes.join('-');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const view = createClothView({
      canvas,
      pitch,
      pinked,
      drape,
      delay,
      seconds: isCalm ? 0 : seconds,
      host: isPressable && !isCalm ? canvas : undefined,
    });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [delay, drape, isCalm, isPressable, pinked, pitch, seconds]);

  useEffect(() => {
    const palette = createPalette(accent);
    const made = { kind, stripes: sett.split('-').map(Number) };
    viewRef.current?.show(`${kind}:${sett}:${accent}`, (shown) => weaveFor(made, palette, shown));
  }, [accent, delay, drape, isCalm, isPressable, kind, pinked, pitch, seconds, sett]);

  useEffect(() => {
    viewRef.current?.light(lit);
  }, [lit]);

  return <canvas ref={canvasRef} aria-hidden="true" className={`block ${className ?? ''}`} />;
}
