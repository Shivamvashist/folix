import { ArrowLeft, ArrowRight } from 'lucide-react';

import { KeyButton } from '@/components/shared/key-button';
import { Button } from '@/components/ui/button';

type QuestionNavProps = {
  /** Missing on the first question. */
  onBack?: () => void;
  /** Missing where an answer is needed. */
  onSkip?: () => void;
  onContinue: () => void;
};

/** Under a question: back, leave it out, or go on. */
export function QuestionNav({ onBack, onSkip, onContinue }: QuestionNavProps) {
  return (
    <div className="mt-10 flex flex-wrap items-center gap-3">
      {onBack ? (
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          Back
        </Button>
      ) : null}
      <div className="ml-auto flex items-center gap-2">
        {onSkip ? (
          <Button variant="ghost" onClick={onSkip}>
            Skip
          </Button>
        ) : null}
        <KeyButton onClick={onContinue}>
          Continue
          <ArrowRight aria-hidden="true" className="group-hover/key:translate-x-1" />
        </KeyButton>
      </div>
    </div>
  );
}
