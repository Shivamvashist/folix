'use client';

import type { IntakeAnswers } from '@folix/schema';
import {
  AtSign,
  Briefcase,
  GraduationCap,
  Link2,
  type LucideIcon,
  NotebookText,
  Quote,
  Sparkles,
  User,
  UserRound,
  Wrench,
} from 'lucide-react';
import { motion } from 'motion/react';

/** The field keys the extractor reports, in the order they pop out. */
export type FoundField =
  | 'name'
  | 'role'
  | 'headline'
  | 'bio'
  | 'email'
  | 'links'
  | 'skills'
  | 'experience'
  | 'education'
  | 'projects';

type FoundItem = { icon: LucideIcon; label: string; value: string };

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function describeFound(field: FoundField, answers: IntakeAnswers): FoundItem {
  switch (field) {
    case 'name':
      return { icon: User, label: 'Name', value: answers.name };
    case 'role':
      return { icon: UserRound, label: 'Role', value: answers.role };
    case 'headline':
      return { icon: Quote, label: 'Headline', value: answers.headline };
    case 'bio':
      return {
        icon: Sparkles,
        label: 'About you',
        value: `${answers.bio.slice(0, 60)}${answers.bio.length > 60 ? '...' : ''}`,
      };
    case 'email':
      return { icon: AtSign, label: 'Email', value: answers.email };
    case 'links': {
      const names = [
        answers.links.github && 'GitHub',
        answers.links.linkedin && 'LinkedIn',
        answers.links.website && 'Website',
      ].filter(Boolean);
      return { icon: Link2, label: 'Links', value: names.join(', ') };
    }
    case 'skills': {
      const count = answers.skills.split(',').filter((skill) => skill.trim()).length;
      return { icon: Wrench, label: 'Skills', value: plural(count, 'skill', 'skills') };
    }
    case 'experience':
      return {
        icon: Briefcase,
        label: 'Experience',
        value: plural(answers.experience.length, 'role', 'roles'),
      };
    case 'education':
      return {
        icon: GraduationCap,
        label: 'Education',
        value: plural(answers.education.length, 'entry', 'entries'),
      };
    case 'projects':
      return {
        icon: NotebookText,
        label: 'Projects',
        value: plural(answers.projects.length, 'project', 'projects'),
      };
    default: {
      const unhandled: never = field;
      throw new Error(`Unhandled found field: ${String(unhandled)}`);
    }
  }
}

type CvFoundProps = {
  found: readonly FoundField[];
  answers: IntakeAnswers;
};

/**
 * What the scan found, popping out of the page one by one. Each chip flies in from the left,
 * where the page is, and settles into the grid.
 */
export function CvFound({ found, answers }: CvFoundProps) {
  if (found.length === 0) {
    return (
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-border bg-card p-6 leading-relaxed text-muted-foreground"
      >
        We could not pick much out of this file, which happens with unusual layouts. No problem: we will ask a
        few quick questions instead.
      </motion.p>
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2" aria-label="What we found in your CV">
      {found.map((field, index) => {
        const item = describeFound(field, answers);
        return (
          <motion.li
            key={field}
            initial={{ opacity: 0, x: -90, y: 20, scale: 0.6, rotate: -8 }}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 17, delay: 0.15 + index * 0.13 }}
            className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-soft"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-foreground">
              <item.icon aria-hidden="true" className="size-4.5" />
            </span>
            <span className="min-w-0">
              <span className="eyebrow block">{item.label}</span>
              <span className="block truncate font-medium">{item.value}</span>
            </span>
          </motion.li>
        );
      })}
    </ul>
  );
}
