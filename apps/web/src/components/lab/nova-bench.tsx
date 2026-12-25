'use client';

import { type AccentId, createDemoContent } from '@folix/schema';
import { ACCENTS } from '@folix/templates';
import {
  buildSky,
  getThemeStyle,
  NightSky,
  NOVA_INK,
  NOVA_NIGHT,
  NOVA_TITLE,
  SkyStage,
} from '@folix/templates/lab';

import { Specimen } from '@/components/lab/specimen';

const NOVA = 'packages/templates/src/nova';
const SKY = buildSky(createDemoContent());

type NovaBenchProps = { accent: AccentId; className: string; titleClassName: string };

/** The sky of Nova, with its dial. */
export function NovaBench({ accent, className, titleClassName }: NovaBenchProps) {
  return (
    <section
      aria-labelledby="lab-nova"
      style={getThemeStyle({ accent }, 'dark')}
      className={`${NOVA_NIGHT} ${NOVA_INK} ${className}`}
    >
      <h2 id="lab-nova" className={titleClassName}>
        Nova
      </h2>
      <Specimen
        name="Night sky"
        hint="Drag it round to go back in time. Rest on a trail for its name, or turn the dial."
        file={`${NOVA}/sky.tsx, ${NOVA}/sky-view.ts, ${NOVA}/stage.tsx, ${NOVA}/dial.tsx`}
        className="mt-8"
      >
        <div className="@container w-full overflow-clip rounded-xl">
          <NightSky sky={SKY} accent={ACCENTS[accent].solid} isStill={false} className={NOVA_NIGHT}>
            <SkyStage hasDial={SKY !== null} className="relative flex min-h-[100svh] items-end p-8 @4xl:p-12">
              <p data-words className={`text-5xl @4xl:text-7xl ${NOVA_TITLE}`}>
                Shivam
              </p>
            </SkyStage>
          </NightSky>
        </div>
      </Specimen>
    </section>
  );
}
