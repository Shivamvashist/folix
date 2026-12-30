/** Enough letters for the widest page. What does not fit is cut off at the edge. */
const LETTERS = 1400;

/**
 * A line that is not a line: words, printed as small as on a banknote. Rest on it and they grow
 * until they can be read. Its height never changes, so nothing around it moves.
 */
export function MicroRule({ text }: { text: string }) {
  const words = `${text.trim()}  \u00b7  `;
  return (
    <span
      aria-hidden="true"
      className="group/rule -my-2.5 flex h-6 cursor-default items-center overflow-hidden whitespace-pre select-none"
    >
      <span className="origin-left scale-[0.2] text-[0.9rem] leading-none font-bold text-(--ink) transition-[scale,color] duration-300 ease-out group-hover/rule:scale-100 group-hover/rule:text-(--ink) motion-reduce:transition-none">
        {words.repeat(Math.ceil(LETTERS / words.length))}
      </span>
    </span>
  );
}
