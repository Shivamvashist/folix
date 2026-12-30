import { Magnified } from './magnified';
import { FOCUS, MUTED } from './style';

export type Mention = { targetId: string; title: string };

type IndexEntryProps = { children: string; mentions: readonly Mention[] };

/** One line of the index: a skill, and where in the work above it was used. */
export function IndexEntry({ children, mentions }: IndexEntryProps) {
  return (
    <li className="group/entry flex flex-wrap items-baseline gap-x-4 border-b border-(--rule) py-2.5 transition-colors duration-150 hover:border-(--ink)">
      <span className="min-w-0 flex-1 text-[clamp(1.25rem,2.2cqi,1.75rem)] leading-tight font-bold tracking-tight [overflow-wrap:break-word]">
        <Magnified text={children} />
      </span>
      {mentions.length > 0 ? (
        <span className={`flex flex-wrap justify-end gap-x-4 text-[0.95rem] ${MUTED}`}>
          {mentions.map(({ targetId, title }) => (
            <a
              key={targetId}
              href={`#${targetId}`}
              className={`rounded-sm py-1 underline-offset-4 transition-colors duration-150 group-hover/entry:text-(--ink) hover:underline ${FOCUS}`}
            >
              {title}
            </a>
          ))}
        </span>
      ) : null}
    </li>
  );
}
