import { Plus } from 'lucide-react';

import { PREMIUM_ANSWERS } from '@/content/premium';

/** What people ask before they pay for something. Native `<details>`, so it also works without scripts. */
export function PremiumAnswers() {
  return (
    <section aria-labelledby="premium-answers" className="grid gap-x-16 gap-y-5 lg:grid-cols-[18rem_1fr]">
      <h2 id="premium-answers" className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
        Before you ask
      </h2>
      <div className="divide-y divide-border border-y border-border">
        {PREMIUM_ANSWERS.map(({ question, answer }) => (
          <details key={question} name="premium-answers" className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-3 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
              {question}
              <Plus
                aria-hidden="true"
                className="size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-45"
              />
            </summary>
            <p className="max-w-2xl pb-5 leading-relaxed text-muted-foreground">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
