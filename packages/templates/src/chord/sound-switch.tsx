import { FOCUS, TITLE } from './style';
import type { Tune } from './tuning';

/** Turns the sound on and off. Its string is straight while it is silent. */
export function SoundSwitch({
  isLoud,
  now,
  onChange,
}: {
  isLoud: boolean;
  /** What is being played, if anything is. */
  now: Tune | null;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="sticky bottom-4 flex justify-end gap-2 px-4 pb-4 in-[[inert]]:hidden @3xl:bottom-6 @3xl:px-8">
      {now ? (
        <p
          key={now.id}
          aria-hidden="true"
          className="flex h-11 max-w-[60cqi] animate-[chord-now_0.35s_cubic-bezier(0.2,1.6,0.4,1)] items-center gap-2.5 bg-(--bare) px-4 text-(--black) motion-reduce:animate-none"
        >
          {now.year === null ? null : <span className="text-[0.95rem] tabular-nums">{now.year}</span>}
          <span className={`truncate text-xl ${TITLE} leading-tight`}>{now.title}</span>
          <style href="chord-now" precedence="default">
            {'@keyframes chord-now{from{transform:translateY(120%)}}'}
          </style>
        </p>
      ) : null}
      <button
        type="button"
        aria-pressed={isLoud}
        onClick={() => onChange(!isLoud)}
        className={`pointer-events-auto flex h-11 items-center gap-2.5 bg-(--black) px-2.5 text-[0.95rem] font-semibold text-(--bare) ring-2 ring-(--t-accent) transition-transform duration-150 active:scale-95 motion-reduce:transition-none @3xl:pr-4 ${FOCUS} focus-visible:outline-(--black)`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 fill-none stroke-(--t-accent) stroke-2">
          <path
            d="M2 12C5 12 6 12 8 12S10 12 12 12S14 12 16 12S19 12 22 12"
            className={`transition-[d] duration-300 ease-[cubic-bezier(0.3,2,0.5,1)] motion-reduce:transition-none ${isLoud ? "[d:path('M2_12C4_12_5_4_8_4S10_20_12_20S14_7_16_7S19_12_22_12')]" : ''}`}
          />
        </svg>
        <span className="@max-3xl:sr-only">Sound {isLoud ? 'on' : 'off'}</span>
      </button>
    </div>
  );
}
