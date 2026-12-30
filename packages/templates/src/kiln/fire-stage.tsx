'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';

import type { Firing } from './firing';
import { FlatPot } from './flat-pot';
import { FOCUS, MUTED, TITLE } from './style';
import { useStage } from '../three/use-stage';
import { useWorkshop } from './workshop';

/** What a hand held in front of the kiln would say, from the first role to the last. */
const HEAT = ['White hot', 'Still glowing', 'Cooling down', 'Cool enough to hold'] as const;

/** The mouth of the kiln, beside the roles. It cools while somebody reads, and the glaze shows its colour. */
export function FireStage({ children }: { children: ReactNode }) {
  const { clay, studio, studioKey, isEditing } = useWorkshop();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [heat, setHeat] = useState(0);
  const { state, stage } = useStage<Firing>({
    canvasRef,
    sceneKey: studioKey,
    isCalm: isEditing,
    create: async () => {
      const { Firing } = await import('./firing');
      return new Firing(clay, studio);
    },
    measure: () => {
      const box = rootRef.current?.getBoundingClientRect();
      if (!box) return 0;
      const high = window.innerHeight;
      // It starts to cool once the kiln is in full view, and is cold when the last role is read.
      const share = (high * 0.28 - box.top) / Math.max(high * 0.5, box.height - high * 0.62);
      const progress = Math.min(1, Math.max(0, share));
      const next = Math.min(HEAT.length - 1, Math.floor(progress * HEAT.length));
      if (next !== heat) setHeat(next);
      return progress;
    },
  });

  useEffect(
    () =>
      clay.listen(() => {
        stage.current?.act.reshape();
        stage.current?.wake();
      }),
    [clay, stage],
  );

  return (
    <div
      ref={rootRef}
      className="@4xl:grid @4xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @4xl:gap-x-[clamp(3rem,8cqi,9rem)]"
    >
      <div className="mb-12 @4xl:sticky @4xl:top-[calc(var(--page-top,0px)+7svh)] @4xl:mb-0 @4xl:self-start">
        <button
          type="button"
          disabled={isEditing}
          onClick={() => {
            stage.current?.act.stoke();
            stage.current?.wake();
          }}
          aria-label="Stoke the fire"
          title="Stoke the fire"
          className={`group relative mx-auto block h-[min(74svh,40rem)] max-h-[128cqi] w-full max-w-[26rem] rounded-t-[50cqi] rounded-b-md bg-[color-mix(in_oklab,var(--night),#7a5a48_34%)] p-3 shadow-[0_0_0_1px_rgb(255_255_255/0.07),0_30px_60px_-20px_rgb(0_0_0/0.8)] transition-transform duration-300 active:scale-[0.99] motion-reduce:transition-none @3xl:p-4 ${FOCUS}`}
        >
          <span className="relative block size-full overflow-hidden rounded-t-[50cqi] rounded-b-[2px] bg-black shadow-[inset_0_0_30px_rgb(0_0_0/0.9)]">
            <canvas
              ref={canvasRef}
              className={`absolute inset-0 size-full transition-opacity duration-700 motion-reduce:transition-none ${state === 'drawn' ? '' : 'opacity-0'}`}
            />
            {state === 'flat' ? <FlatPot glaze={studio.glazes[0].coat} /> : null}
            <span className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_10px_34px_6px_rgb(0_0_0/0.72)]" />
          </span>
        </button>
        {state === 'drawn' && !isEditing ? (
          <p
            className={`mt-5 flex flex-wrap items-baseline justify-center gap-x-4 text-center in-[[inert]]:hidden`}
          >
            <span className={`text-xl ${TITLE}`}>{HEAT[heat]}</span>
            <span className={MUTED}>Press the kiln to stoke it.</span>
          </p>
        ) : null}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
