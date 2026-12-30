import { type Curve, throwPot, THROWN, toOutline } from './shape';

const SIZE = 100;

/** The outline of a pot in one glaze, for a browser that cannot draw in three dimensions. */
export function FlatPot({ curve = throwPot(THROWN), glaze }: { curve?: Curve; glaze: string }) {
  const high = curve.height * SIZE;
  return (
    <svg
      viewBox={`-120 ${-high - 20} 240 ${high + 40}`}
      aria-hidden="true"
      className="absolute inset-0 m-auto h-4/5 max-w-full"
    >
      <ellipse cy="0" rx="78" ry="9" fill="var(--ink)" opacity="0.14" />
      <path d={toOutline(curve, SIZE)} fill={glaze} />
      <path
        d={toOutline(curve, SIZE)}
        fill="var(--fired)"
        style={{ clipPath: `inset(${(high * 0.86).toFixed(0)}px 0 0 0)` }}
      />
    </svg>
  );
}
