'use client';

import type { TemplateId } from '@folix/schema';
import { ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useId } from 'react';

import { CvMachine } from '@/components/intake/cv/cv-machine';
import { StepTitle } from '@/components/intake/step-screen';
import { Highlight } from '@/components/shared/marks';
import { ROUTES } from '@/config/routes';
import { CV_MAX_MB } from '@/lib/cv-file';
import { withTemplateParam } from '@/lib/template-param';

type CvPickScreenProps = {
  error: string | null;
  onProblem: (problem: string | null) => void;
  onEntered: (file: File) => void;
  /** Travels on to the quick form, for who has no CV. */
  templateId: TemplateId | null;
  readsWithGemini: boolean;
};

/** The start of the CV flow: the machine wants a file. */
export function CvPickScreen({
  error,
  onProblem,
  onEntered,
  templateId,
  readsWithGemini,
}: CvPickScreenProps) {
  const errorId = useId();
  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:grid-rows-[1fr_auto] lg:gap-y-6">
      <div className="self-end">
        <p className="eyebrow">CV upload</p>
        <StepTitle>
          Feed it your CV. It <Highlight>reads it for you.</Highlight>
        </StepTitle>
        <p className="mt-5 max-w-md text-lead text-muted-foreground">
          Drop a PDF or Word file anywhere on this page, up to {CV_MAX_MB} MB. You check everything before it
          is used.
        </p>
        <CvProblem id={errorId} problem={error} />
      </div>
      <div className="max-lg:mt-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <CvMachine
          problemId={error ? errorId : undefined}
          onProblem={onProblem}
          onEntered={onEntered}
          className="text-[length:clamp(10px,min((100vw-2.5rem)/24,(100svh-14rem)/34.5),16px)]"
        />
      </div>
      <div>
        <CvPrivacy readsWithGemini={readsWithGemini} className="max-w-md" />
        <NoCv templateId={templateId ?? undefined} />
      </div>
    </div>
  );
}

/** What was wrong with a file. The key of the machine points to it. */
export function CvProblem({ id, problem }: { id: string; problem: string | null }) {
  if (!problem) return null;
  return (
    <p id={id} role="alert" className="mt-5 text-destructive">
      {problem}
    </p>
  );
}

/** The other way in, for who has no CV. The picked template goes along. */
export function NoCv({ templateId }: { templateId: TemplateId | undefined }) {
  return (
    <p className="mt-6 text-sm text-muted-foreground">
      No CV to hand?{' '}
      <Link
        href={withTemplateParam(ROUTES.quickForm, templateId)}
        className="font-medium text-foreground underline underline-offset-4"
      >
        Answer a few questions instead
      </Link>
      .
    </p>
  );
}

export function CvPrivacy({ readsWithGemini, className }: { readsWithGemini: boolean; className?: string }) {
  return (
    <p className={`flex items-start gap-2 text-sm text-muted-foreground ${className ?? ''}`}>
      <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>
        {readsWithGemini
          ? 'Your file goes to Google Gemini, an AI service, to be read once. We do not keep it. '
          : 'Your file is read once to pick out your details, then thrown away. '}
        Phone numbers and home addresses are never copied to your page.
      </span>
    </p>
  );
}
