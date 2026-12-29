'use client';

import { getAvatarUrl } from '@folix/templates';
import { motion } from 'motion/react';
import Image from 'next/image';
import { createContext, type ReactNode, use } from 'react';

import { TOUR_CONTENT } from '@/content/tour';

const { basics, experience, projects, skills, education } = TOUR_CONTENT;

/** When the beam reaches each part of the page on its first way down, in seconds. */
export const BEAM_AT = {
  name: 0.45,
  headline: 0.7,
  experience: 0.95,
  projects: 1.25,
  skills: 1.5,
  education: 1.7,
} as const;

const HEADING =
  'mt-[1.6em] mb-[0.7em] border-b border-border pb-[0.3em] font-mono text-[0.8em] tracking-[0.14em] uppercase';

/** False while the CV still hangs in the claw: nothing has read it yet. */
const MarkedContext = createContext(true);

/** A highlighter stroke, drawn as the beam passes. */
function Marked({ at, children }: { at: number; children: ReactNode }) {
  const isMarked = use(MarkedContext);
  if (!isMarked) return <span className="text-foreground">{children}</span>;
  return (
    <span className="relative isolate inline-block text-foreground">
      <motion.span
        className="absolute inset-x-[-0.2em] inset-y-0 -z-10 origin-left rounded-sm bg-brand/70"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: at, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      />
      {children}
    </span>
  );
}

/** The example CV: set small, like a page seen whole. Its size follows its box. */
export function TourSheet({ isMarked = true }: { isMarked?: boolean }) {
  return (
    <MarkedContext value={isMarked}>
      <div className="@container mt-[0.75em]">
        <div className="relative text-[3.6cqi] leading-[1.45] text-muted-foreground">
          <Image
            src={getAvatarUrl('bucket')}
            alt=""
            width={64}
            height={64}
            unoptimized
            className="absolute top-0 right-0 size-[5.4em] rounded-[0.9em] bg-brand object-cover"
          />
          <p className="font-display text-[2.25em] leading-none font-semibold tracking-tight">
            <Marked at={BEAM_AT.name}>{basics.name}</Marked>
          </p>
          <p className="mt-[0.6em]">
            {basics.role}, {basics.location}
          </p>
          <p className="mt-[0.8em] font-medium">
            <Marked at={BEAM_AT.headline}>{basics.headline.text}</Marked>
          </p>

          <p className={HEADING}>Experience</p>
          {experience.map((job, index) => (
            <div key={job.id} className="mb-[0.5em]">
              <p className="flex justify-between gap-2 font-medium">
                <Marked at={BEAM_AT.experience + index * 0.1}>
                  {job.role}, {job.company}
                </Marked>
                <span className="shrink-0">{job.period}</span>
              </p>
              <p className="truncate">{job.highlights[0]?.text}</p>
            </div>
          ))}

          <p className={HEADING}>Projects</p>
          {projects.map((project, index) => (
            <p key={project.id} className="truncate">
              <span className="font-medium">
                <Marked at={BEAM_AT.projects + index * 0.08}>{project.title.text}</Marked>
              </span>{' '}
              {project.highlights[0]?.text}
            </p>
          ))}

          <p className={HEADING}>Skills</p>
          <p className="line-clamp-2">
            <Marked at={BEAM_AT.skills}>{skills[0]?.items.slice(0, 3).join(', ')}</Marked>,{' '}
            {skills
              .slice(1)
              .flatMap((group) => group.items)
              .join(', ')}
          </p>

          <p className={HEADING}>Education</p>
          <p className="truncate">
            <Marked at={BEAM_AT.education}>{education[0]?.qualification}</Marked>, {education[0]?.school}
          </p>
        </div>
      </div>
    </MarkedContext>
  );
}
