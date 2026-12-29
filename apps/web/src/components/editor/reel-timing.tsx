'use client';

import { DEFAULT_REEL_PACE, REEL_CLIP_SECONDS, REEL_PACES, type ReelPace } from '@folix/schema';
import { planReel } from '@folix/templates';
import { Minus, Plus, RotateCcw } from 'lucide-react';

import { useEditorStore } from '@/components/editor/editor-context';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { moveInRadioGroup } from '@/lib/radio-keys';
import { cn } from '@/lib/utils';

const PACE_LABELS: Record<ReelPace, { label: string; hint: string }> = {
  relaxed: { label: 'Relaxed', hint: 'About 150 words a minute' },
  natural: { label: 'Natural', hint: 'About 200 words a minute' },
  brisk: { label: 'Brisk', hint: 'About 280 words a minute' },
};

const STEP_BUTTON =
  'flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-30';

function formatTime(seconds: number): string {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function clamp(value: number): number {
  return Math.min(REEL_CLIP_SECONDS.max, Math.max(REEL_CLIP_SECONDS.min, Math.round(value)));
}

/**
 * How long each Reel clip plays. Automatic timing follows reading length at the chosen pace;
 * any clip can be given its own length instead. Shown only while Reel is the template. The
 * list comes from the template's own plan, so it always matches what plays.
 */
export function ReelTiming() {
  const content = useEditorStore((state) => state.document.content);
  const theme = useEditorStore((state) => state.document.theme);
  const setTheme = useEditorStore((state) => state.setTheme);
  const plans = planReel(content, theme);
  const pace = theme.reel?.pace ?? DEFAULT_REEL_PACE;
  const total = plans.reduce((sum, plan) => sum + plan.duration, 0);
  const hasCustom = plans.some((plan) => plan.isCustom);

  function save(nextPace: ReelPace, seconds: Record<string, number>) {
    // Only clips that still exist keep a length, so deleted projects never linger.
    const ids = new Set(plans.map((plan) => plan.id));
    const kept = Object.fromEntries(Object.entries(seconds).filter(([id]) => ids.has(id)));
    setTheme({ ...theme, reel: { pace: nextPace, seconds: kept } });
  }

  function setLength(id: string, value: number | null) {
    const seconds = { ...theme.reel?.seconds };
    if (value === null) delete seconds[id];
    else seconds[id] = clamp(value);
    save(pace, seconds);
  }

  return (
    <SidebarGroup title="Reel timing">
      <p className="text-sm text-muted-foreground">
        Each clip plays for as long as it takes to read. Pick a pace, or give any clip its own length.
      </p>

      <div
        role="radiogroup"
        onKeyDown={moveInRadioGroup}
        aria-label="Reading pace"
        className="mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1"
      >
        {REEL_PACES.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={option === pace}
            tabIndex={option === pace ? 0 : -1}
            title={PACE_LABELS[option].hint}
            onClick={() => save(option, theme.reel?.seconds ?? {})}
            className={cn(
              'h-9 rounded-xl text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              option === pace ? 'bg-card shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {PACE_LABELS[option].label}
          </button>
        ))}
      </div>

      <p className="mt-4 flex items-baseline justify-between text-sm">
        <span className="text-muted-foreground">Runtime</span>
        <span className="font-mono tabular-nums">{formatTime(total)}</span>
      </p>

      <ul className="mt-2 max-h-80 space-y-0.5 overflow-y-auto border-t border-border pt-2">
        {plans.map((plan) => (
          <li key={plan.id} className="flex items-center gap-2 py-1">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{plan.label}</span>
              <span className="block text-xs text-muted-foreground">
                {plan.kind}
                {plan.isCustom ? ' · your length' : ' · automatic'}
              </span>
            </span>
            <span className="flex items-center">
              <button
                type="button"
                className={STEP_BUTTON}
                aria-label={`Shorter: ${plan.label}`}
                disabled={plan.duration <= REEL_CLIP_SECONDS.min}
                onClick={() => setLength(plan.id, plan.duration - 1)}
              >
                <Minus aria-hidden="true" className="size-3.5" />
              </button>
              <input
                key={`${plan.id}-${plan.duration}`}
                type="number"
                inputMode="numeric"
                min={REEL_CLIP_SECONDS.min}
                max={REEL_CLIP_SECONDS.max}
                defaultValue={plan.duration}
                aria-label={`Seconds for ${plan.label}`}
                onBlur={(event) => {
                  const input = event.currentTarget;
                  // Emptied means nothing was chosen, not the shortest clip.
                  if (input.value.trim() === '') input.value = String(plan.duration);
                  else if (Number(input.value) !== plan.duration) setLength(plan.id, Number(input.value));
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.currentTarget.blur();
                }}
                className={cn(
                  'h-7 w-10 [appearance:textfield] rounded-lg bg-transparent text-center font-mono text-sm tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-inner-spin-button]:appearance-none',
                  plan.isCustom && 'bg-brand-soft font-semibold',
                )}
              />
              <button
                type="button"
                className={STEP_BUTTON}
                aria-label={`Longer: ${plan.label}`}
                disabled={plan.duration >= REEL_CLIP_SECONDS.max}
                onClick={() => setLength(plan.id, plan.duration + 1)}
              >
                <Plus aria-hidden="true" className="size-3.5" />
              </button>
              <button
                type="button"
                className={cn(STEP_BUTTON, !plan.isCustom && 'invisible')}
                aria-label={`Back to automatic: ${plan.label}`}
                title={`Automatic: ${plan.autoSeconds}s`}
                onClick={() => setLength(plan.id, null)}
              >
                <RotateCcw aria-hidden="true" className="size-3.5" />
              </button>
            </span>
          </li>
        ))}
      </ul>

      {hasCustom ? (
        <button
          type="button"
          onClick={() => save(pace, {})}
          className="mt-3 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Set every clip back to automatic
        </button>
      ) : null}
    </SidebarGroup>
  );
}
