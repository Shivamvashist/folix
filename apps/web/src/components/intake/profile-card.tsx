'use client';

import { type IntakeAnswers, parseSkills, splitLines } from '@folix/schema';
import { Briefcase, Link2, MapPin, NotebookText } from 'lucide-react';
import { AnimatePresence, motion, useAnimate, useReducedMotion } from 'motion/react';
import { type ReactNode, useEffect, useRef } from 'react';

import { Claw } from '@/components/machine/claw';
import { Note } from '@/components/shared/marks';
import { cn } from '@/lib/utils';

type ProfileCardProps = {
  answers: IntakeAnswers;
  /** The sheet swings in its claw whenever this changes: with every question answered. */
  swing?: string;
  className?: string;
};

const POP = {
  initial: { opacity: 0, y: 10, scale: 0.92 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, scale: 0.92 },
  transition: { type: 'spring', stiffness: 320, damping: 22 },
} as const;

/** Turns an element a little back and forth when `on` changes, not the first time. */
function useSwing(on: string | undefined) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const shouldReduceMotion = useReducedMotion();
  const last = useRef(on);

  useEffect(() => {
    if (last.current === on) return;
    last.current = on;
    if (shouldReduceMotion) return;
    animate(scope.current, { rotate: [0, 2.2, -1.5, 0.8, 0] }, { duration: 1.1, ease: 'easeOut' });
  }, [on, animate, scope, shouldReduceMotion]);

  return scope;
}

/**
 * The portfolio taking shape beside the questions, on a sheet that hangs in the claw. Each answer pops into the card as it is
 * given, so the person sees their page being written as they go. Decorative: the answers are
 * already on screen in the form, so it is hidden from screen readers.
 */
export function ProfileCard({ answers, swing, className }: ProfileCardProps) {
  const sheet = useSwing(swing);
  const project = answers.projects[0];
  const job = answers.experience[0];
  const skills = parseSkills(answers.skills)
    .flatMap((group) => group.items)
    .slice(0, 6);
  const linkCount = Object.values(answers.links).flatMap(splitLines).length;
  const isEmpty = !answers.name.trim() && !answers.role.trim() && !answers.headline.trim();

  return (
    <div aria-hidden="true" className={cn('relative', className)}>
      <div ref={sheet} className="relative origin-[50%_-20rem] pt-9">
        <div className="absolute inset-x-0 top-0 text-[15px]">
          <Claw isOpen={false} />
        </div>
        <Note className="absolute top-0 right-2 rotate-3">taking shape</Note>
        <motion.div
          layout
          className="rounded-3xl border border-border bg-card p-7 shadow-lift"
          transition={{ type: 'spring', stiffness: 200, damping: 26 }}
        >
          <p className="eyebrow">Your portfolio, so far</p>

          <AnimatePresence mode="popLayout" initial={false}>
            {isEmpty ? (
              <motion.div key="empty" {...POP} className="mt-6 space-y-3">
                <div className="h-8 w-2/3 rounded-lg bg-muted" />
                <div className="h-4 w-1/2 rounded-full bg-muted" />
                <div className="h-4 w-5/6 rounded-full bg-muted" />
              </motion.div>
            ) : null}
          </AnimatePresence>

          <motion.div layout className="mt-5">
            <AnimatePresence initial={false}>
              {answers.name.trim() ? (
                <motion.p
                  key="name"
                  layout
                  {...POP}
                  className="font-display text-3xl leading-tight font-semibold tracking-tight"
                >
                  {answers.name}
                </motion.p>
              ) : null}
              {answers.role.trim() ? (
                <motion.p key="role" layout {...POP} className="mt-1 text-muted-foreground">
                  {answers.role}
                </motion.p>
              ) : null}
              {answers.headline.trim() ? (
                <motion.p key="headline" layout {...POP} className="mt-4 text-lg leading-snug">
                  <span className="highlight text-brand-foreground">{answers.headline}</span>
                </motion.p>
              ) : null}
            </AnimatePresence>
          </motion.div>

          <motion.ul layout className="mt-6 space-y-2.5 text-sm">
            <AnimatePresence initial={false}>
              {answers.location.trim() ? (
                <Row key="location" icon={<MapPin className="size-4" />}>
                  {answers.location}
                </Row>
              ) : null}
              {project?.title.trim() ? (
                <Row key="project" icon={<NotebookText className="size-4" />}>
                  <span className="font-medium">{project.title}</span>
                  {project.outcome.trim() ? (
                    <span className="text-muted-foreground">: {project.outcome}</span>
                  ) : null}
                </Row>
              ) : null}
              {job?.company.trim() ? (
                <Row key="job" icon={<Briefcase className="size-4" />}>
                  {[job.role, job.company].filter((part) => part.trim()).join(' at ')}
                </Row>
              ) : null}
              {linkCount > 0 ? (
                <Row key="links" icon={<Link2 className="size-4" />}>
                  {linkCount} {linkCount === 1 ? 'link' : 'links'}
                </Row>
              ) : null}
            </AnimatePresence>
          </motion.ul>

          {skills.length > 0 ? (
            <motion.ul layout className="mt-5 flex flex-wrap gap-1.5">
              <AnimatePresence initial={false}>
                {skills.map((skill) => (
                  <motion.li
                    key={skill}
                    layout
                    {...POP}
                    className="rounded-full border border-border px-2.5 py-1 font-mono text-xs"
                  >
                    {skill}
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          ) : null}
        </motion.div>
      </div>
    </div>
  );
}

function Row({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <motion.li layout {...POP} className="flex items-start gap-2.5">
      <span className="mt-0.5 text-muted-foreground">{icon}</span>
      <span className="min-w-0 leading-snug">{children}</span>
    </motion.li>
  );
}
