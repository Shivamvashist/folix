'use client';

import type { ReportReason } from '@folix/db';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { ActionFailure, retryUnlessActionFailure, toFailureMessage } from '@/lib/action-failure';
import type { ActionResult } from '@/lib/action-result';
import { dismissReportsAction } from '@/server/moderation/dismiss-reports.action';
import { endTakedownAction } from '@/server/moderation/end-takedown.action';
import { takeDownAction } from '@/server/moderation/take-down.action';

export type ModerationStep =
  | { kind: 'takeDown'; target: { portfolioId: string } | { slug: string }; reason: ReportReason }
  | { kind: 'dismiss'; reportIds: string[] }
  | { kind: 'endTakedown'; portfolioId: string; outcome: 'live' | 'unpublished' };

function send(step: ModerationStep): Promise<ActionResult> {
  switch (step.kind) {
    case 'takeDown':
      return takeDownAction({ target: step.target, reason: step.reason });
    case 'dismiss':
      return dismissReportsAction({ reportIds: step.reportIds });
    case 'endTakedown':
      return endTakedownAction({ portfolioId: step.portfolioId, outcome: step.outcome });
  }
}

/** Runs one moderation step, then reads the lists again. Every step is safe to repeat. */
export function useModeration(onDone: (step: ModerationStep) => void) {
  const router = useRouter();
  const mutation = useMutation({
    mutationFn: async (step: ModerationStep) => {
      const result = await send(step);
      if (!result.ok) throw new ActionFailure(result.error.message);
    },
    retry: retryUnlessActionFailure,
    onSuccess: (_data, step) => {
      onDone(step);
      router.refresh();
    },
  });
  return {
    run: mutation.mutate,
    isPending: mutation.isPending,
    failure: toFailureMessage(mutation.error),
  };
}
