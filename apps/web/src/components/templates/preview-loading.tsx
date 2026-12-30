import { cn } from '@/lib/utils';

/** Light passing over something that is on its way. It goes when the real page is there. */
export function PreviewSheen() {
  return (
    <span className="absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-linear-to-r from-transparent via-background/60 to-transparent group-data-live/preview:hidden motion-safe:animate-sheen motion-reduce:hidden" />
  );
}

/**
 * Stands where a page is about to be: the mark of its template, and light passing over the rough shape
 * of a page. Only transforms move, so a wall of them costs nothing.
 */
export function PreviewLoading({ mark, className }: { mark?: string; className?: string }) {
  return (
    <div
      data-loading=""
      className={cn('absolute inset-0 overflow-hidden bg-muted text-muted-foreground', className)}
    >
      <span className="absolute inset-x-[8%] top-[9%] flex items-center justify-between">
        <span className="h-2 w-16 rounded-full bg-foreground/10" />
        <span className="h-2 w-28 rounded-full bg-foreground/8" />
      </span>
      <span className="absolute top-[26%] left-[8%] h-[12%] w-[52%] rounded-lg bg-foreground/10" />
      <span className="absolute top-[42%] left-[8%] h-[12%] w-[36%] rounded-lg bg-foreground/10" />
      <span className="absolute inset-x-[8%] bottom-[9%] grid h-[26%] grid-cols-3 gap-[3%]">
        <span className="rounded-lg bg-foreground/7" />
        <span className="rounded-lg bg-foreground/7" />
        <span className="rounded-lg bg-foreground/7" />
      </span>
      {mark ? (
        <span className="absolute top-[26%] right-[8%] grid size-16 place-items-center rounded-2xl bg-background font-display text-xl font-semibold text-foreground shadow-soft group-data-live/preview:animate-none motion-safe:animate-bob">
          {mark}
        </span>
      ) : null}
      <PreviewSheen />
    </div>
  );
}
