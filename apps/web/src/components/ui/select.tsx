'use client';

import { Select as SelectPrimitive } from '@base-ui/react/select';
import { cn } from 'cn';
import { Check, ChevronDown, type LucideIcon } from 'lucide-react';

type SelectProps<TValue extends string> = {
  /** What the choice is about, for screen readers: the button itself shows only what is chosen. */
  label: string;
  options: readonly { value: TValue; label: string }[];
  value: TValue;
  onChange: (value: TValue) => void;
  icon?: LucideIcon;
  className?: string;
};

/**
 * One of a list, opened on a press. For a few short choices `ChoicePills` shows them all at once. Arrow
 * keys, typing the first letters, Enter and Escape work as in the device's own list.
 */
function Select<TValue extends string>({
  label,
  options,
  value,
  onChange,
  icon: Icon,
  className,
}: SelectProps<TValue>) {
  return (
    <SelectPrimitive.Root
      items={options}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
      modal={false}
    >
      <SelectPrimitive.Trigger
        data-slot="select"
        aria-label={label}
        className={cn(
          'group/select flex h-10 min-w-0 cursor-pointer items-center gap-2 rounded-xl border border-border bg-background pr-2.5 pl-3 text-left text-sm font-medium transition-[background-color,border-color] duration-200 outline-none select-none hover:bg-accent focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 data-popup-open:border-ring data-popup-open:bg-accent pointer-coarse:h-11',
          className,
        )}
      >
        {Icon ? <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" /> : null}
        <SelectPrimitive.Value className="min-w-0 flex-1 truncate" />
        <SelectPrimitive.Icon className="shrink-0 text-muted-foreground transition-transform duration-300 ease-out-expo group-data-popup-open/select:rotate-180">
          <ChevronDown aria-hidden="true" className="size-4" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner
          alignItemWithTrigger={false}
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-50 outline-none select-none"
        >
          <SelectPrimitive.Popup className="max-w-[min(20rem,var(--available-width))] min-w-(--anchor-width) origin-(--transform-origin) overflow-clip rounded-2xl border border-border bg-popover text-popover-foreground shadow-lift transition-[opacity,scale,translate] duration-200 ease-out-expo outline-none data-ending-style:scale-97 data-ending-style:opacity-0 data-ending-style:duration-100 data-starting-style:-translate-y-1 data-starting-style:scale-97 data-starting-style:opacity-0">
            <SelectPrimitive.List className="max-h-[min(20rem,var(--available-height))] scroll-py-1.5 space-y-0.5 overflow-y-auto overscroll-contain p-1.5">
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  className="flex min-h-10 cursor-pointer items-center gap-3 rounded-xl pr-2.5 pl-3 text-sm text-muted-foreground outline-none data-highlighted:bg-accent data-highlighted:text-foreground pointer-coarse:min-h-11 data-selected:font-medium data-selected:text-foreground"
                >
                  <SelectPrimitive.ItemText className="min-w-0 flex-1 truncate">
                    {option.label}
                  </SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground">
                    <Check aria-hidden="true" strokeWidth={3} className="size-3" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

export { Select };
