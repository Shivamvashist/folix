import { cn } from '@/lib/utils';

/** The outline of a gear around 0,0 with a radius of 50. */
function drawGear(teeth: number): string {
  const step = (Math.PI * 2) / teeth;
  const at = (radius: number, angle: number) =>
    `${(Math.cos(angle) * radius).toFixed(2)} ${(Math.sin(angle) * radius).toFixed(2)}`;
  const outline = Array.from({ length: teeth }, (_, index) => {
    const from = index * step;
    return [
      at(41, from),
      at(41, from + step * 0.42),
      at(50, from + step * 0.52),
      at(50, from + step * 0.88),
    ].join(' L ');
  });
  return `M ${outline.join(' L ')} Z`;
}

const GEARS = { 10: drawGear(10), 16: drawGear(16) } as const;

type GearProps = {
  teeth: keyof typeof GEARS;
  isReversed?: boolean;
  /** Its size, its place, and how long one turn takes (`[animation-duration:20s]`). */
  className?: string;
};

/** A turning gear, as a line. Decorative. */
export function Gear({ teeth, isReversed = false, className }: GearProps) {
  return (
    <svg
      viewBox="-52 -52 104 104"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      className={cn('animate-spin ease-linear', isReversed && '[animation-direction:reverse]', className)}
    >
      <path d={GEARS[teeth]} />
      <circle r="28" />
      <circle r="7" />
      <path d="M0 -28V-7M0 28V7M-28 0H-7M28 0H7" />
    </svg>
  );
}
