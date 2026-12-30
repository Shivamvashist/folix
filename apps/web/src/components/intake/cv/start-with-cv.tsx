'use client';

import type { TemplateId } from '@folix/schema';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useLayoutEffect, useState } from 'react';

import { CvMachine } from '@/components/intake/cv/cv-machine';
import { CvPrivacy, CvProblem, NoCv } from '@/components/intake/cv/cv-pick-screen';
import { ROUTES } from '@/config/routes';
import { CV_MAX_MB, handOverCv } from '@/lib/cv-file';
import { withTemplateParam } from '@/lib/template-param';

type StartWithCvProps = {
  templateId: TemplateId | undefined;
  /** Whether the file goes to Google Gemini, which the note beside the machine then says. */
  readsWithGemini: boolean;
};

/** The first way to start, ready to use where it stands: a CV dropped here is read on the next page. */
export function StartWithCv({ templateId, readsWithGemini }: StartWithCvProps) {
  const router = useRouter();
  const problemId = useId();
  const [problem, setProblem] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const next = withTemplateParam(ROUTES.cvUpload, templateId);

  useEffect(() => router.prefetch(next), [router, next]);

  // Next keeps this page alive after leaving it. Coming back, the machine has to be hungry again.
  useLayoutEffect(() => () => setRound((count) => count + 1), []);

  return (
    <section
      aria-labelledby="start-cv-title"
      className="relative z-10 grid grid-cols-1 gap-x-10 gap-y-9 rounded-3xl border border-border bg-card p-7 max-sm:px-5 sm:p-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[1fr_auto] lg:gap-y-6 lg:pl-12"
    >
      <div className="self-end">
        <p className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
          Fastest: about 2 minutes
        </p>
        <h2 id="start-cv-title" className="mt-3 font-display text-title font-semibold">
          Start with your CV
        </h2>
        <p className="mt-4 max-w-md text-lead text-muted-foreground">
          We pick out your details and ask only for what is missing. PDF or Word, up to {CV_MAX_MB} MB.
        </p>
        <CvProblem id={problemId} problem={problem} />
      </div>
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <CvMachine
          key={round}
          problemId={problem ? problemId : undefined}
          onProblem={setProblem}
          onEntered={(file) => {
            handOverCv(file);
            router.push(next);
          }}
          isOnRail
          className="mt-4 text-[length:clamp(9.5px,(100vw-5.5rem)/24,12.5px)]"
        />
      </div>
      <div className="self-start">
        <CvPrivacy readsWithGemini={readsWithGemini} className="max-w-md" />
        <NoCv templateId={templateId} />
      </div>
    </section>
  );
}
