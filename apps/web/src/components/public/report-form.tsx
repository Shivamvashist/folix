'use client';

import type { ReportReason } from '@folix/db';
import { useMutation } from '@tanstack/react-query';
import { Check, CircleCheck } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { getPublicPortfolioRoute } from '@/config/routes';
import { cn } from '@/lib/utils';
import { submitReportAction } from '@/server/report/submit-report.action';

const REASONS: { id: ReportReason; label: string; hint: string }[] = [
  { id: 'impersonation', label: 'Pretends to be someone', hint: 'Uses another person’s name or work' },
  { id: 'scam', label: 'Scam or phishing', hint: 'Asks for money, passwords or personal details' },
  { id: 'spam', label: 'Spam', hint: 'Advertising or links that are not a portfolio' },
  { id: 'offensive', label: 'Hateful or offensive', hint: 'Abuse, harassment or graphic content' },
  { id: 'other', label: 'Something else', hint: 'Tell us below' },
];

class ReportFailure extends Error {}

/** The report form for one public page. Sends the report with no details about the reporter. */
export function ReportForm({ slug }: { slug: string }) {
  const detailsId = useId();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [website, setWebsite] = useState('');

  const report = useMutation({
    mutationFn: async () => {
      const result = await submitReportAction({ slug, reason, details, website });
      if (!result.ok) throw new ReportFailure(result.error.message);
    },
    retry: (failureCount, error) => !(error instanceof ReportFailure) && failureCount < 1,
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reason || report.isPending) return;
    report.mutate();
  }

  if (report.isSuccess) {
    return (
      <div role="status" className="mt-10 rounded-3xl bg-muted p-7">
        <CircleCheck aria-hidden="true" className="size-6 text-success" />
        <p className="mt-4 font-display text-2xl font-semibold tracking-tight">
          Thank you. We have your report.
        </p>
        <p className="mt-2 text-muted-foreground">
          We look at every report and take pages down when they break the rules.
        </p>
      </div>
    );
  }

  const failure = report.error
    ? report.error instanceof ReportFailure
      ? report.error.message
      : 'The report did not send. Check your connection and try again.'
    : null;

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-10 space-y-8">
      <p className="text-sm text-muted-foreground">
        Reporting{' '}
        <Link
          href={getPublicPortfolioRoute(slug)}
          className="font-mono text-foreground underline-offset-4 hover:underline"
        >
          folix/{slug}
        </Link>
      </p>

      <fieldset>
        <legend className="text-sm font-medium">What is wrong?</legend>
        <div role="radiogroup" aria-label="Reason" className="mt-3 grid gap-2">
          {REASONS.map((item) => {
            const isSelected = item.id === reason;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setReason(item.id)}
                className={cn(
                  'flex items-start gap-3 rounded-2xl border p-4 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  isSelected ? 'border-foreground bg-muted' : 'border-border bg-card hover:bg-accent',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border',
                    isSelected ? 'border-foreground bg-foreground text-background' : 'border-input',
                  )}
                >
                  {isSelected ? <Check className="size-3" strokeWidth={3} /> : null}
                </span>
                <span>
                  <span className="block font-medium">{item.label}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{item.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor={detailsId}>Details (optional)</Label>
        <textarea
          id={detailsId}
          value={details}
          maxLength={1000}
          rows={4}
          onChange={(event) => setDetails(event.target.value)}
          placeholder="Anything that helps us check, such as the real person’s page"
          className="w-full rounded-xl border border-input bg-card px-3.5 py-3 text-base transition-[border-color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 md:text-sm"
        />
      </div>

      {/* Hidden from people and assistive technology. Only bots fill it in. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={website}
        onChange={(event) => setWebsite(event.target.value)}
        className="absolute -left-[9999px] size-px opacity-0"
      />

      {failure ? (
        <p role="alert" className="text-sm text-destructive">
          {failure}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={!reason || report.isPending}>
        {report.isPending ? 'Sending...' : 'Send report'}
      </Button>
    </form>
  );
}
