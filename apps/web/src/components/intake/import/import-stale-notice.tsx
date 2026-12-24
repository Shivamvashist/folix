import { Button } from '@/components/ui/button';

type ImportStaleNoticeProps = { onUseLatest: () => void; onKeep: () => void };

/** Shown when the source portfolio was saved again after the person started changing its copy. */
export function ImportStaleNotice({ onUseLatest, onKeep }: ImportStaleNoticeProps) {
  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-brand-soft p-5"
    >
      <p className="max-w-md text-sm leading-relaxed">
        <span className="font-medium">That portfolio has been edited since you started here.</span> Use its
        latest details, or keep the ones on this screen with your changes.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={onUseLatest}>
          Use the latest
        </Button>
        <Button size="sm" variant="ghost" onClick={onKeep}>
          Keep mine
        </Button>
      </div>
    </div>
  );
}
