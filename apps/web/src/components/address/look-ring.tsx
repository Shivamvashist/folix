/** A ring that fills until the next look, and turns while one is on its way. Give it a new key for each look. */
export function LookRing({ isLooking, durationMs }: { isLooking: boolean; durationMs: number }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={isLooking ? 'size-5 shrink-0 motion-safe:animate-spin' : 'size-5 shrink-0 -rotate-90'}
    >
      <circle cx="10" cy="10" r="8" fill="none" strokeWidth="2.5" className="stroke-foreground/15" />
      <circle
        cx="10"
        cy="10"
        r="8"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray="1"
        className={isLooking ? 'stroke-foreground' : 'stroke-foreground motion-safe:animate-fill-ring'}
        style={isLooking ? { strokeDashoffset: 0.7 } : { animationDuration: `${durationMs}ms` }}
      />
    </svg>
  );
}
