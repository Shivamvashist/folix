'use client';

import { type AccentId, AVATAR_IDS, type AvatarId, DEMO_AVATAR_ID } from '@folix/schema';
import {
  CAMEO_LOUD,
  CastProvider,
  Character,
  fitGreeting,
  getThemeStyle,
  Glass,
  Greeting,
  Plant,
  Snail,
  YoYo,
} from '@folix/templates/lab';
import { useState } from 'react';

import { Specimen } from '@/components/lab/specimen';
import { AvatarCycle } from '@/components/templates/avatar-cycle';

const CAMEO = 'packages/templates/src/cameo';
const GREETING = fitGreeting("Hi, I'm Shivam", { width: 94, height: 30 });

type CameoBenchProps = { accent: AccentId; className: string; titleClassName: string };

/** The pieces of Cameo. */
export function CameoBench({ accent, className, titleClassName }: CameoBenchProps) {
  const [avatar, setAvatar] = useState<AvatarId>(DEMO_AVATAR_ID);

  return (
    <section
      aria-labelledby="lab-cameo"
      style={getThemeStyle({ accent }, 'light')}
      className={`bg-[oklch(0.955_0.007_85)] text-[oklch(0.2_0.008_70)] ${className}`}
    >
      <h2 id="lab-cameo" className={titleClassName}>
        Cameo
      </h2>
      <CastProvider>
        <div className="mt-8 space-y-10">
          <Specimen
            name="Greeting"
            hint="Move over the letters: some grow, the rest make room. Press the character below for a wave."
            file={`${CAMEO}/greeting.tsx, ${CAMEO}/greeting-data.ts`}
          >
            <div className="@container w-full">
              <div style={{ fontSize: `${GREETING.size}cqi` }}>
                <Greeting greeting={GREETING} className={`block text-center leading-none ${CAMEO_LOUD}`} />
              </div>
            </div>
          </Specimen>
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            <Specimen
              name="Character"
              hint={`One of ${AVATAR_IDS.length}. It turns, looks, blinks, and gives when pressed.`}
              file={`${CAMEO}/character.tsx, ${CAMEO}/head-view.ts`}
            >
              <div className="flex flex-col items-center gap-3">
                <Character avatar={avatar} className="w-48" />
                <AvatarCycle value={avatar} onChange={setAvatar} />
              </div>
            </Specimen>
            <Specimen name="Glass" hint="Press to take a sip." file={`${CAMEO}/glass.tsx`}>
              <Glass />
            </Specimen>
            <Specimen
              name="Plant"
              hint="Grows as you scroll to it, one leaf per role. Sways when touched."
              file={`${CAMEO}/plant.tsx`}
            >
              <Plant roles={5} />
            </Specimen>
            <Specimen name="Yo-yo" hint="Press and let it run." file={`${CAMEO}/yo-yo.tsx`}>
              <YoYo />
            </Specimen>
            <Specimen
              name="Snail"
              hint="As fast as you scroll. Touch it and it hides."
              file={`${CAMEO}/snail.tsx`}
              className="lg:col-span-2"
            >
              <div className="w-full self-end">
                <Snail />
              </div>
            </Specimen>
          </div>
        </div>
      </CastProvider>
    </section>
  );
}
