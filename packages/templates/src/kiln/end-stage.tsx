'use client';

import { type PointerEvent, type ReactNode, useEffect, useRef } from 'react';

import { MessageBox } from '../message/message-box';
import { StampSend } from '../message/stamp-send';
import { toSeed } from '../seed';
import type { TemplateUi } from '../types';
import type { Ending } from './ending';
import { FlatPot } from './flat-pot';
import { Hand, useHand } from './hand';
import { readPassage } from './roll';
import { MESSAGE_LOOK } from './style';
import { toPoint, useStage } from '../three/use-stage';
import { useWorkshop } from './workshop';

type EndStageProps = {
  ui: TemplateUi;
  name: string;
  pieces: readonly { id: string; ringCount: number }[];
  /** The words before and after the message box. */
  before: ReactNode;
  after: ReactNode;
};

/** The end of the story: the pot from the wheel, out of the kiln. A message to the owner falls into it. */
export function EndStage({ ui, name, pieces, before, after }: EndStageProps) {
  const { clay, studio, studioKey, isEditing } = useWorkshop();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const held = useRef<number | null>(null);
  const { state, stage } = useStage<Ending>({
    canvasRef,
    sceneKey: `${studioKey}-${pieces.map(({ id, ringCount }) => `${id}${ringCount}`).join()}`,
    isCalm: isEditing,
    create: async () => {
      const { Ending } = await import('./ending');
      return new Ending(
        clay,
        studio,
        pieces.map(({ id, ringCount }) => ({ ringCount, seed: toSeed(id) })),
      );
    },
    measure: () => readPassage(canvasRef.current),
  });

  const { handRef, puppet, isReady } = useHand(!isEditing && state === 'drawn');

  /** Puts the hand where the mouse is, as long as that is on the pot. */
  function reach(event: PointerEvent<HTMLCanvasElement>) {
    if (event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    const { x, y } = toPoint(event, event.currentTarget);
    const isHand = held.current !== null || (stage.current?.act.isOnPot(x, y) ?? false);
    event.currentTarget.style.cursor = isHand && isReady ? 'none' : '';
    if (isHand)
      puppet.current?.go(
        event.clientX - box.left,
        event.clientY - box.top,
        held.current === null ? 'turn' : 'grip',
      );
    else puppet.current?.leave();
  }

  useEffect(
    () =>
      clay.listen(() => {
        stage.current?.act.reshape();
        stage.current?.wake();
      }),
    [clay, stage],
  );

  return (
    <div className="grid grid-cols-1 gap-y-6 @4xl:grid-cols-[minmax(0,6fr)_minmax(0,7fr)] @4xl:items-center @4xl:gap-x-[clamp(2rem,5cqi,6rem)]">
      <div className="min-w-0">
        {before}
        <MessageBox
          ui={ui}
          name={name}
          Send={StampSend}
          look={MESSAGE_LOOK}
          className="mt-10"
          onSent={() => {
            stage.current?.act.receive();
            stage.current?.wake();
          }}
        />
        {after}
      </div>
      <div className="relative -mx-6 aspect-[1/1.02] max-h-[86svh] @3xl:mx-0 @4xl:-mr-10 @4xl:w-auto @4xl:justify-self-stretch">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          onPointerDown={(event) => {
            held.current = event.clientX;
            event.currentTarget.setPointerCapture(event.pointerId);
            reach(event);
          }}
          onPointerMove={(event) => {
            if (held.current === null) {
              reach(event);
              return;
            }
            stage.current?.act.turn((event.clientX - held.current) / event.currentTarget.clientWidth);
            held.current = event.clientX;
            reach(event);
            stage.current?.wake();
          }}
          onPointerUp={(event) => {
            held.current = null;
            reach(event);
          }}
          onPointerLeave={() => puppet.current?.leave()}
          onPointerCancel={() => (held.current = null)}
          className={`absolute inset-0 size-full cursor-grab touch-pan-y [mask-image:linear-gradient(90deg,transparent,#000_5%,#000_86%,transparent)] transition-opacity duration-700 active:cursor-grabbing motion-reduce:transition-none ${state === 'drawn' ? '' : 'opacity-0'}`}
        />
        <Hand ref={handRef} className="w-20" />
        {state === 'flat' ? <FlatPot glaze={studio.glazes[0].coat} /> : null}
      </div>
    </div>
  );
}
