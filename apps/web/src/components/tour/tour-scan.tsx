'use client';

import {
  ArrowRight,
  Briefcase,
  GraduationCap,
  type LucideIcon,
  NotebookText,
  Quote,
  User,
  Wrench,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useEffectEvent, useState } from 'react';

import { CvScanner } from '@/components/intake/cv/cv-scanner';
import { FoundChip } from '@/components/intake/cv/found-chip';
import { BEAM_AT, TourSheet } from '@/components/tour/tour-sheet';
import { Button } from '@/components/ui/button';
import { TOUR, TOUR_CONTENT } from '@/content/tour';
import { plural } from '@/lib/format';

/** The beam goes down the page and back up once. */
const SCAN_MS = 3600;
/** Long enough to take in what was found. */
const REST_MS = 1100;

const { basics, projects, experience, skills, education } = TOUR_CONTENT;

type Found = { icon: LucideIcon; label: string; value: string; at: number };

const FOUND: readonly Found[] = [
  { icon: User, label: 'Name', value: `${basics.name}, ${basics.location}`, at: BEAM_AT.name },
  { icon: Quote, label: 'Headline', value: basics.headline.text, at: BEAM_AT.headline },
  {
    icon: Briefcase,
    label: 'Experience',
    value: experience.map((job) => job.company).join(', '),
    at: BEAM_AT.experience,
  },
  {
    icon: NotebookText,
    label: plural(projects.length, 'project'),
    value: TOUR.scan.foundProjects,
    at: BEAM_AT.projects,
  },
  {
    icon: Wrench,
    label: plural(skills.flatMap((group) => group.items).length, 'skill'),
    value: TOUR.scan.foundSkills,
    at: BEAM_AT.skills,
  },
  {
    icon: GraduationCap,
    label: 'Education',
    value: education[0]?.qualification ?? '',
    at: BEAM_AT.education,
  },
];

type TourScanProps = {
  /** Wait for a press instead of moving on: for people who asked for less movement. */
  isStill: boolean;
  onDone: () => void;
};

/** Inside the machine: the example CV lands under the beam, and what is on it comes off the page. */
export function TourScan({ isStill, onDone }: TourScanProps) {
  const [isScanning, setIsScanning] = useState(true);
  const finish = useEffectEvent(onDone);

  useEffect(() => {
    const settle = setTimeout(() => setIsScanning(false), SCAN_MS);
    const leave = isStill ? undefined : setTimeout(() => finish(), SCAN_MS + REST_MS);
    return () => {
      clearTimeout(settle);
      clearTimeout(leave);
    };
  }, [isStill]);

  return (
    <div className="mx-auto grid w-full max-w-6xl items-center gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[18rem_1fr] lg:gap-16">
      <div className="mx-auto w-full max-w-64 lg:max-w-none">
        <div className="relative">
          {/* The slot is up there: its light, and the rails the paper came down on. */}
          <div
            aria-hidden="true"
            className="absolute inset-x-2 -top-[100vh] bottom-1/2 border-x border-foreground/15 bg-linear-to-b from-brand/25 to-transparent max-lg:hidden"
          />
          <motion.div
            className="relative"
            initial={{ y: '-90vh' }}
            animate={{ y: 0 }}
            transition={{ type: 'spring', stiffness: 170, damping: 19 }}
          >
            <CvScanner fileName={TOUR.scan.fileName} isScanning={isScanning} isPaper>
              <TourSheet />
            </CvScanner>
          </motion.div>
        </div>
        <p className="note mt-1 -rotate-2 text-center whitespace-nowrap max-lg:text-xl">
          {TOUR.scan.disclaimer}
        </p>
      </div>

      <div className="max-lg:order-first">
        <h1 className="max-w-xl font-display text-title font-semibold">
          {isScanning ? TOUR.scan.title : TOUR.scan.titleDone}
        </h1>
        <p className="mt-4 max-w-lg text-lead text-muted-foreground">{TOUR.scan.lead}</p>
        <ul className="mt-8 hidden gap-3 sm:grid sm:grid-cols-2" aria-label={TOUR.scan.foundLabel}>
          {FOUND.map((item) => (
            <FoundChip
              key={item.label}
              icon={item.icon}
              label={item.label}
              value={item.value}
              delay={item.at + 0.15}
            />
          ))}
        </ul>
        {isStill ? (
          <Button size="lg" variant="brand" className="mt-8" onClick={onDone}>
            {TOUR.scan.continue}
            <ArrowRight aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
