import { LAMP } from './style';

/** The three lamps as a picture, for the editor. */
export function Lamps() {
  return (
    <div aria-hidden="true" className="flex gap-1.5 py-2">
      {Object.values(LAMP).map((colour) => (
        <span key={colour} className={`size-3 rounded-full ${colour}`} />
      ))}
    </div>
  );
}

type LampProps = {
  tone: keyof typeof LAMP;
  sign: string;
  label: string;
  isOn?: boolean;
  onPress: () => void;
  className?: string;
};

export function Lamp({ tone, sign, label, isOn, onPress, className = '' }: LampProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isOn}
      onClick={onPress}
      className={`group/lamp grid h-9 w-6 place-items-center outline-none pointer-coarse:h-11 pointer-coarse:w-9 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`grid size-3.5 place-items-center rounded-full font-sans text-[0.8rem] leading-none font-bold text-black/70 transition-transform duration-150 group-hover/lamp:scale-125 group-focus-visible/lamp:ring-2 group-focus-visible/lamp:ring-white group-active/lamp:scale-90 ${LAMP[tone]}`}
      >
        <span className="opacity-0 transition-opacity duration-150 group-hover/lamps:opacity-100">
          {sign}
        </span>
      </span>
    </button>
  );
}
