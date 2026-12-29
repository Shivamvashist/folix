import type { TemplateId } from '@folix/schema';
import { ArrowRight, MessagesSquare, SendHorizontal, Sparkles } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';

import { LinkButton } from '@/components/shared/link-button';
import { Highlight, Note } from '@/components/shared/marks';
import { ROUTES } from '@/config/routes';
import { parseTemplateParam, TEMPLATE_PARAM, withTemplateParam } from '@/lib/template-param';

export const metadata: Metadata = { title: 'AI interview' };

/** The conversation the interview will have. Shown as a preview until the AI is connected. */
const PREVIEW_MESSAGES = [
  { from: 'folix', text: 'Hi! Tell me about a project you are proud of. What was it?' },
  { from: 'you', text: 'I rebuilt our checkout page.' },
  { from: 'folix', text: 'Nice. What changed because of that? Anything you could measure?' },
  { from: 'you', text: 'It loaded in 1.1s instead of 3.8s, and fewer people dropped off.' },
  { from: 'folix', text: 'That is a strong result. Roughly how many fewer people dropped off?' },
] as const;

/**
 * The AI interview. The screen is built in the product's look; the conversation behind it
 * arrives with the AI work (Milestone 7). Until then, it previews how it will feel and points
 * to the paths that work today.
 */
export default function InterviewPage({ searchParams }: PageProps<'/app/new/interview'>) {
  return (
    <div className="mx-auto grid max-w-5xl gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
      <div>
        <p className="eyebrow inline-flex items-center gap-2">
          <MessagesSquare aria-hidden="true" className="size-3.5" />
          AI interview
        </p>
        <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          A conversation that finds <Highlight>the specifics.</Highlight>
        </h1>
        <p className="mt-5 text-lead text-muted-foreground">
          8 to 12 short questions, with follow-ups whenever an answer is vague. It is how outcomes and numbers
          make it onto your page. The interview opens soon.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Suspense fallback={<OtherWays />}>
            <OtherWaysWithTemplate searchParams={searchParams} />
          </Suspense>
        </div>
      </div>

      <div aria-hidden="true" className="relative">
        <Note className="absolute -top-9 left-6 -rotate-3">a preview</Note>
        <div className="rounded-[2rem] border border-border bg-card p-5 shadow-lift sm:p-6">
          <div className="flex items-center gap-3 border-b border-border pb-4">
            <span className="flex size-9 items-center justify-center rounded-full bg-brand text-brand-foreground">
              <Sparkles className="size-4" />
            </span>
            <div>
              <p className="text-sm font-semibold">Folix interviewer</p>
              <p className="text-xs text-muted-foreground">Asks, never invents</p>
            </div>
          </div>
          <ul className="space-y-3 py-5">
            {PREVIEW_MESSAGES.map((message, index) => (
              <li
                key={index}
                className={
                  message.from === 'folix'
                    ? 'max-w-[85%] rounded-2xl rounded-tl-md bg-muted px-4 py-3 text-sm leading-relaxed'
                    : 'ml-auto max-w-[85%] rounded-2xl rounded-tr-md bg-foreground px-4 py-3 text-sm leading-relaxed text-background'
                }
              >
                {message.text}
              </li>
            ))}
            <li className="flex w-16 gap-1 rounded-2xl rounded-tl-md bg-muted px-4 py-4">
              <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
              <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:150ms]" />
              <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:300ms]" />
            </li>
          </ul>
          <div className="flex items-center gap-2 rounded-full border border-input bg-background py-1.5 pr-1.5 pl-5">
            <span className="flex-1 text-sm text-muted-foreground">Type your answer...</span>
            <span className="flex size-9 items-center justify-center rounded-full bg-foreground/20 text-background">
              <SendHorizontal className="size-4" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The paths that work today. A template picked in the gallery comes along. */
function OtherWays({ templateId }: { templateId?: TemplateId }) {
  return (
    <>
      <LinkButton href={withTemplateParam(ROUTES.quickForm, templateId)} variant="brand" size="lg">
        Use the quick form
        <ArrowRight aria-hidden="true" />
      </LinkButton>
      <LinkButton href={withTemplateParam(ROUTES.cvUpload, templateId)} variant="outline" size="lg">
        Upload a CV
      </LinkButton>
    </>
  );
}

async function OtherWaysWithTemplate({
  searchParams,
}: Pick<PageProps<'/app/new/interview'>, 'searchParams'>) {
  return <OtherWays templateId={parseTemplateParam((await searchParams)[TEMPLATE_PARAM])} />;
}
