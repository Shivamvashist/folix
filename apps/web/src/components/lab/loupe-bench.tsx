'use client';

import { type AccentId, createDemoContent } from '@folix/schema';
import {
  buildFrames,
  fitName,
  FrameLink,
  getThemeStyle,
  IndexEntry,
  Lamp,
  LightTable,
  Magnified,
  NameLines,
  readYears,
  Sheet,
} from '@folix/templates/lab';

import { Specimen } from '@/components/lab/specimen';

const LOUPE = 'packages/templates/src/loupe';
const CONTENT = createDemoContent();
const FRAMES = buildFrames(CONTENT);
const NAME = fitName(CONTENT.basics.name, { width: 60, height: 13.5, smallest: 4.4, letter: 0.84 });

type LoupeBenchProps = { accent: AccentId; className: string; titleClassName: string };

/** The pieces of Loupe, lying on one light table so the lamp and the index reach the sheet. */
export function LoupeBench({ accent, className, titleClassName }: LoupeBenchProps) {
  return (
    <section aria-labelledby="lab-loupe">
      <LightTable
        targets={FRAMES.map((frame) => frame.targetId)}
        isStill={false}
        style={getThemeStyle({ accent }, 'light')}
        className={`bg-(--table) font-loupe-text text-(--ink) ${className}`}
      >
        <h2 id="lab-loupe" className={titleClassName}>
          Loupe
        </h2>
        <div className="mt-8 grid gap-x-10 gap-y-10 lg:grid-cols-2">
          <Specimen
            name="Glass and sheet"
            hint="Move over the sheet, or tab to it and use the arrow keys. On touch, drag the glass."
            file={`${LOUPE}/sheet.tsx, ${LOUPE}/use-glass.ts`}
          >
            <div className="w-full max-w-md">
              <Sheet
                heading={
                  <p
                    className="font-loupe font-bold"
                    style={{ fontSize: `${NAME.size}cqw`, lineHeight: 0.92 }}
                  >
                    <NameLines name={NAME} />
                  </p>
                }
                name={NAME}
                role={CONTENT.basics.role}
                place={CONTENT.basics.location}
                frames={FRAMES}
                years={readYears(CONTENT)}
                blankNote=""
                isStill={false}
              />
            </div>
          </Specimen>
          <div className="grid gap-y-10 sm:grid-cols-2 sm:gap-x-6">
            <Specimen name="Lamp" hint="Switch it. The dark spreads from here." file={`${LOUPE}/lamp.tsx`}>
              <Lamp />
            </Specimen>
            <Specimen
              name="Frame number"
              hint="Hover, then press. It copies a link and a light runs across."
              file={`${LOUPE}/frame-link.tsx`}
            >
              <div className="scale-150">
                <FrameLink index={1} targetId="lab-loupe" title="this bench" />
              </div>
            </Specimen>
            <Specimen
              name="Index"
              hint="Rest on a line and its frames light up on the sheet."
              file={`${LOUPE}/index-entry.tsx`}
            >
              <ul className="w-full text-lg">
                {['React', 'TypeScript'].map((skill) => (
                  <IndexEntry
                    key={skill}
                    mentions={FRAMES.flatMap(({ tools, targetId, title }, index) =>
                      tools.includes(skill.toLowerCase()) ? [{ index, targetId, title }] : [],
                    )}
                  >
                    {skill}
                  </IndexEntry>
                ))}
              </ul>
            </Specimen>
            <Specimen name="Swelling line" hint="Run the pointer along it." file={`${LOUPE}/magnified.tsx`}>
              <p className="font-loupe text-2xl font-bold tracking-tight">
                <Magnified text="hello@example.com" />
              </p>
            </Specimen>
          </div>
        </div>
      </LightTable>
    </section>
  );
}
