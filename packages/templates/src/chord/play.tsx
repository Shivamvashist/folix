'use client';

import { useInstrument } from './instrument-context';
import { FOCUS, TITLE } from './style';

/** Plays one project or role, or everything. While it sounds, the same button stops it. */
export function PlayButton({ id, title, label }: { id: string | null; title: string; label: string }) {
  const { tunes, isStill, playing, isCareer, play } = useInstrument();
  const isPlaying = id === null ? isCareer : playing === id;
  const isPlayable = tunes.some((tune) => tune.chord.length > 0 && (id === null || tune.id === id));
  if (!isPlayable || isStill) return null;
  return (
    <button
      type="button"
      onClick={() => play(id)}
      aria-label={`${isPlaying ? 'Stop' : label}${title ? `: ${title}` : ''}`}
      className={`group inline-flex h-14 items-center gap-3.5 bg-(--loud) pr-6 pl-4 text-(--loud-text) transition-transform duration-150 active:scale-[0.97] motion-reduce:transition-none ${FOCUS}`}
    >
      <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center gap-1">
        {isPlaying ? (
          [0, 1, 2, 3].map((bar) => (
            <span
              key={bar}
              style={{ animationDelay: `${bar * -0.19}s` }}
              className="h-full w-1 origin-center animate-[chord-bar_0.5s_ease-in-out_infinite_alternate] bg-current motion-reduce:animate-none"
            />
          ))
        ) : (
          <svg
            viewBox="0 0 24 24"
            className="size-7 fill-current transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
          >
            <path d="M5 2.5 21 12 5 21.5Z" />
          </svg>
        )}
      </span>
      <span className={`text-2xl ${TITLE}`}>{isPlaying ? 'Stop' : label}</span>
      <style href="chord-bar" precedence="default">
        {'@keyframes chord-bar{from{transform:scaleY(.25)}to{transform:scaleY(1)}}'}
      </style>
    </button>
  );
}

/** A tool on its own string. Pressing it plucks the string. A tool without one is only a word. */
export function ToolButton({ index, children }: { index: number; children: string }) {
  const { pluck } = useInstrument();
  if (index < 0)
    return (
      <span className="inline-flex min-h-11 items-center border-2 border-current/15 px-3.5">{children}</span>
    );
  return (
    <button
      type="button"
      onClick={() => pluck(index)}
      aria-label={`Pluck ${children}`}
      className={`group relative inline-flex min-h-11 items-center gap-2.5 border-2 border-current/35 py-1.5 pr-3.5 pl-3 text-left leading-tight transition-colors duration-200 hover:border-current motion-reduce:transition-none ${FOCUS}`}
    >
      <span
        aria-hidden="true"
        className="relative h-6 w-1 shrink-0 rounded-full bg-(--loud) transition-transform duration-500 ease-[linear(0,1.6_12%,0.5_28%,1.3_44%,0.85_60%,1.06_78%,1)] group-hover:[transform:scaleX(1.8)] group-active:[transform:skewX(-24deg)] group-active:duration-75 motion-reduce:transition-none"
      />
      {children}
    </button>
  );
}

/** The chord of a project, drawn the way guitar books do: every string of the page, and a dot on its own. */
export function ChordBox({ id, className = '' }: { id: string; className?: string }) {
  const { strings, tunes, playing } = useInstrument();
  const chord = tunes.find((tune) => tune.id === id)?.chord ?? [];
  if (chord.length === 0) return null;
  const [gap, row, top] = [14, 24, 8];
  const rows = Math.max(4, Math.min(6, chord.length));
  const [width, height] = [(strings.length - 1) * gap, rows * row];
  const isPlaying = playing === id;
  return (
    <svg
      viewBox={`-10 0 ${width + 20} ${height + top + 6}`}
      aria-hidden="true"
      className={`overflow-visible ${className}`}
    >
      <path d={`M-3 ${top}H${width + 3}`} className="stroke-current" strokeWidth={6} />
      {Array.from({ length: rows }, (_, at) => (
        <path
          key={at}
          d={`M0 ${top + (at + 1) * row}H${width}`}
          className="stroke-current/35"
          strokeWidth={1.5}
        />
      ))}
      {strings.map(({ weight }, index) => (
        <path
          key={index}
          d={`M${index * gap} ${top}V${height + top}`}
          className={chord.includes(index) ? 'stroke-current' : 'stroke-current/45'}
          strokeWidth={1.2 + weight * 1.8}
        />
      ))}
      {chord.map((index, order) => (
        <circle
          key={index}
          cx={index * gap}
          cy={top + ((order % rows) + 0.5) * row}
          r={8.5}
          style={{ transitionDelay: isPlaying ? `${order * 55}ms` : '0ms' }}
          className={`[transform-origin:center] fill-(--t-accent) stroke-(--black) stroke-[2.5] transition-transform duration-300 ease-[cubic-bezier(0.3,2.4,0.5,1)] [transform-box:fill-box] motion-reduce:transition-none ${isPlaying ? 'scale-150' : ''}`}
        />
      ))}
    </svg>
  );
}
