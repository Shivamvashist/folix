'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';

import { Specimen } from '@/components/lab/specimen';
import { LaunchKey } from '@/components/launch/launch-key';
import { type LaunchOrigin, LaunchShow } from '@/components/launch/launch-show';

const LAUNCH = 'apps/web/src/components/launch';

type Stage = 'asleep' | 'ready' | 'sending' | 'live' | 'leaving';

/** What follows each stage of the pretend launch, and after how long. */
const NEXT: Partial<Record<Stage, { stage: Stage; after: number }>> = {
  sending: { stage: 'live', after: 1800 },
  live: { stage: 'leaving', after: 2200 },
  leaving: { stage: 'ready', after: 700 },
};

/** The key and the show of the launch screen, in a small window of their own. Nothing is published. */
export function LaunchBench() {
  const [stage, setStage] = useState<Stage>('asleep');
  const [origin, setOrigin] = useState<LaunchOrigin | null>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const isShowing = stage === 'live' || stage === 'leaving';

  useEffect(() => {
    const next = NEXT[stage];
    if (!next) return;
    const timer = setTimeout(() => setStage(next.stage), next.after);
    return () => clearTimeout(timer);
  }, [stage]);

  function handleLaunch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const box = windowRef.current?.getBoundingClientRect();
    const key = event.currentTarget.querySelector('button')?.getBoundingClientRect();
    if (!box || !key || stage !== 'ready') return;
    const [x, y] = [key.left + key.width / 2 - box.left, key.top + key.height / 2 - box.top];
    setOrigin({ x, y, radius: Math.ceil(Math.hypot(box.width, box.height)) });
    setStage('sending');
  }

  return (
    <section aria-labelledby="lab-launch" className="rounded-[2rem] border border-border bg-card p-5 sm:p-10">
      <h2 id="lab-launch" className="font-display text-3xl font-semibold tracking-tight">
        Launch
      </h2>
      <div className="mt-8">
        <Specimen
          name="Launch key and show"
          hint="Wake it, then press it. It closes to a ring, and its colour floods the window."
          file={`${LAUNCH}/launch-key.tsx`}
        >
          <div className="w-full space-y-6 text-center">
            <div
              ref={windowRef}
              data-theme="dark"
              className="relative grid h-96 w-full place-items-center overflow-hidden rounded-3xl bg-background px-6 text-foreground"
            >
              <form onSubmit={handleLaunch} className="w-full">
                <LaunchKey
                  isReady={stage === 'ready'}
                  isSending={stage === 'sending' || isShowing}
                  hasFailed={false}
                />
              </form>
              {isShowing && origin ? (
                <LaunchShow slug="shivam" origin={origin} isLeaving={stage === 'leaving'} />
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => setStage((current) => (current === 'asleep' ? 'ready' : 'asleep'))}
              className="rounded-full border border-input px-4 py-1.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {stage === 'asleep' ? 'Give it an address' : 'Take the address away'}
            </button>
          </div>
        </Specimen>
      </div>
    </section>
  );
}
