import { LampGrid } from '@/components/shared/lamp-grid';
import { LampSheet } from '@/components/shared/lamp-sheet';

const SHEETS = [
  { name: 'Light', text: 'One lamp under the whole table. It shines brightest through the gaps.', mark: '?' },
  { name: 'Edge', text: 'The rim nearest the lamp catches the light before the paper does.', mark: 'Aa' },
  { name: 'Back', text: 'A note pencilled on the back shows only with the lamp behind it.', mark: 'hi' },
] as const;

/** The lamp under the cards of the landing page. */
export function LampBench({ className, titleClassName }: { className: string; titleClassName: string }) {
  return (
    <section aria-labelledby="lab-lamp" className={`overflow-x-clip border border-border ${className}`}>
      <h2 id="lab-lamp" className={titleClassName}>
        Lamp
      </h2>
      <p className="mt-2 text-muted-foreground">
        Move the pointer over the sheets. With a finger, the lamp stays off.
      </p>
      <LampGrid className="mt-8 grid gap-4 md:grid-cols-3">
        {SHEETS.map((sheet) => (
          <li key={sheet.name}>
            <LampSheet mark={sheet.mark} markClassName="justify-end pt-5 pr-7 text-6xl">
              <h3 className="font-display text-2xl font-semibold tracking-tight">{sheet.name}</h3>
              <p className="mt-8 leading-relaxed text-muted-foreground">{sheet.text}</p>
            </LampSheet>
          </li>
        ))}
      </LampGrid>
      <p className="mt-6 font-mono text-xs text-muted-foreground">
        apps/web/src/components/shared/lamp-grid.tsx
      </p>
    </section>
  );
}
