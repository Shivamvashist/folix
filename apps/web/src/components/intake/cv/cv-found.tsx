'use client';

import { type IntakeAnswers, parseSkills, splitLines } from '@folix/schema';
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

import { FoundChip } from '@/components/intake/cv/found-chip';
import { plural } from '@/lib/format';
import type { FoundField } from '@/stores/cv-flow-store';

type FoundItem = { icon: LucideIcon; label: string; value: string };

function describeFound(field: FoundField, answers: IntakeAnswers): FoundItem {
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
        value: answers.bio,
      };
    case 'email':
      return { icon: AtSign, label: 'Email', value: answers.email };
    case 'links': {
      const names = [
        answers.links.github && 'GitHub',
        answers.links.linkedin && 'LinkedIn',
        answers.links.website && 'Website',
      ].filter(Boolean);
      const more = splitLines(answers.links.more).length;
      if (more > 0) names.push(names.length > 0 ? `${more} more` : plural(more, 'link'));
      return { icon: Link2, label: 'Links', value: names.join(', ') };
    }
    case 'skills': {
      const count = parseSkills(answers.skills).flatMap((group) => group.items).length;
      return { icon: Wrench, label: 'Skills', value: plural(count, 'skill') };
    }
    case 'experience':
      return {
        icon: Briefcase,
        label: 'Experience',
        value: plural(answers.experience.length, 'role'),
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
        value: plural(answers.projects.length, 'project'),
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
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="What we found in your CV">
      {found.map((field, index) => (
        <FoundChip key={field} {...describeFound(field, answers)} delay={0.15 + index * 0.13} />
      ))}
    </ul>
  );
}
