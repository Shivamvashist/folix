import { Gear } from '@/components/tour/gear';

/** Inside the machine: dark in both themes, with its gears turning out of the way of the words. */
export function TourInside() {
  return (
    <div
      aria-hidden="true"
      data-theme="dark"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-background text-foreground/9"
    >
      <Gear teeth={16} className="absolute -right-40 -bottom-48 size-[34rem] [animation-duration:60s]" />
      <Gear
        teeth={10}
        isReversed
        className="absolute right-[17.5rem] -bottom-36 size-[21rem] [animation-duration:37.5s]"
      />
      <Gear
        teeth={16}
        isReversed
        className="absolute -top-44 -left-52 size-[26rem] [animation-duration:60s]"
      />
    </div>
  );
}
