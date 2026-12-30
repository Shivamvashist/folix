import { type IntakeAnswers, isOutcomeVague } from '@folix/schema';

import { getFirstName } from '@/components/intake/answers-path';
import type { IntakeStep } from '@/components/intake/intake-types';

/** The parts of the quick form, in order. The last one is not a question: it is where the look is picked. */
export const QUICK_FORM_CHAPTERS = ['You', 'Best work', 'Background', 'Look'] as const;

/** Questions about a project need one: its answers have nowhere to go without a name. */
const hasProject = (answers: IntakeAnswers) => (answers.projects[0]?.title ?? '').trim() !== '';

/**
 * The quick form, written as a conversation: one question at a time, in plain words, in the
 * order a good interviewer would ask. Required steps are the three a portfolio needs. Every
 * other step can be skipped and filled in later in the editor.
 */
export const QUICK_FORM_STEPS: readonly IntakeStep[] = [
  {
    id: 'name',
    chapter: 'You',
    eyebrow: 'Hello',
    question: () => 'First things first. What should we call you?',
    hint: 'Your name as you want it at the top of your portfolio.',
    fields: [
      {
        path: 'name',
        label: 'Your name',
        placeholder: 'Your full name',
        autoComplete: 'name',
        isLabelHidden: true,
        isRequired: true,
      },
    ],
  },
  {
    id: 'role',
    chapter: 'You',
    eyebrow: 'About you',
    question: (answers) => `Nice to meet you, ${getFirstName(answers) || 'friend'}. What do you do?`,
    hint: 'The title you want people to remember you by.',
    fields: [
      {
        path: 'role',
        label: 'Your role',
        placeholder: 'Frontend engineer',
        autoComplete: 'organization-title',
        isLabelHidden: true,
        isRequired: true,
        suggestions: [
          'Frontend engineer',
          'Full-stack engineer',
          'Backend engineer',
          'Product designer',
          'Data scientist',
          'Student',
        ],
      },
    ],
  },
  {
    id: 'headline',
    chapter: 'You',
    eyebrow: 'About you',
    question: () => 'In one sentence, what are you best at?',
    hint: 'This becomes the headline of your page. Say what you do and why it matters.',
    note: 'make it yours',
    fields: [
      {
        path: 'headline',
        label: 'Your one-line summary',
        placeholder: 'I make slow products feel instant.',
        isLabelHidden: true,
        isRequired: true,
      },
    ],
  },
  {
    id: 'location',
    chapter: 'You',
    eyebrow: 'About you',
    question: () => 'Where are you based?',
    hint: 'A city is enough. Leave it out if you prefer.',
    isOptional: true,
    fields: [
      {
        path: 'location',
        label: 'City',
        placeholder: 'Bengaluru',
        autoComplete: 'address-level2',
        isLabelHidden: true,
      },
    ],
  },
  {
    id: 'bio',
    chapter: 'You',
    eyebrow: 'About you',
    question: () => 'Tell us a little about how you work.',
    hint: 'Two or three sentences for the About section. What do you care about? What do people come to you for?',
    isOptional: true,
    fields: [
      {
        path: 'bio',
        label: 'About you',
        kind: 'textarea',
        placeholder:
          'I work across design and engineering, and I care about the half second between a tap and a result.',
        isLabelHidden: true,
      },
    ],
  },
  {
    id: 'project',
    chapter: 'Best work',
    eyebrow: 'Your best work',
    question: () => 'Now the good part. Which project are you proudest of?',
    hint: 'Just its name for now. We will ask about it next.',
    isOptional: true,
    fields: [
      {
        path: 'projects.0.title',
        label: 'Project name',
        placeholder: 'Rebuilding checkout for speed',
        isLabelHidden: true,
      },
    ],
  },
  {
    id: 'work',
    chapter: 'Best work',
    isAsked: hasProject,
    eyebrow: 'Your best work',
    question: (answers) => `What did you do on “${answers.projects[0]?.title.trim() || 'it'}”?`,
    hint: 'Your part, not the team’s. One point per line: each becomes a point on your page.',
    isOptional: true,
    fields: [
      {
        path: 'projects.0.work',
        label: 'What you did, one point per line',
        kind: 'textarea',
        placeholder: 'Moved checkout rendering to the server\nCut the JavaScript sent to the page by 60%',
        isLabelHidden: true,
      },
    ],
  },
  {
    id: 'outcome',
    chapter: 'Best work',
    isAsked: hasProject,
    eyebrow: 'Your best work',
    question: () => 'And what changed because of it?',
    hint: 'The result is what readers remember most. It becomes the last point.',
    note: 'numbers help',
    isOptional: true,
    nudge: (answers) =>
      isOutcomeVague(answers.projects[0]?.outcome ?? '')
        ? 'A number makes this much stronger: time saved, users reached, money made.'
        : null,
    fields: [
      {
        path: 'projects.0.outcome',
        label: 'The outcome',
        placeholder: 'Load time fell to 1.1 seconds and drop-off fell by 20%.',
        isLabelHidden: true,
      },
    ],
  },
  {
    id: 'stack',
    chapter: 'Best work',
    isAsked: hasProject,
    eyebrow: 'Your best work',
    question: () => 'What did you build it with?',
    hint: 'Separate tools with commas.',
    isOptional: true,
    fields: [
      {
        path: 'projects.0.stack',
        label: 'Tools and technologies',
        placeholder: 'React, Next.js, TypeScript',
        isLabelHidden: true,
      },
    ],
  },
  {
    id: 'experience',
    chapter: 'Background',
    eyebrow: 'Where you work',
    question: () => 'Where do you work now, or where did you last work?',
    hint: 'Skip this if you are a student or between roles. You can add more roles in the editor.',
    isOptional: true,
    fields: [
      {
        path: 'experience.0.company',
        label: 'Company',
        placeholder: 'Company name',
        autoComplete: 'organization',
      },
      { path: 'experience.0.role', label: 'Your role there', placeholder: 'Senior frontend engineer' },
      { path: 'experience.0.period', label: 'When', placeholder: '2023 to now' },
    ],
  },
  {
    id: 'skills',
    chapter: 'Background',
    eyebrow: 'Your toolkit',
    question: () => 'What are you really good with?',
    hint: 'Your strongest skills and tools, separated by commas.',
    isOptional: true,
    fields: [
      {
        path: 'skills',
        label: 'Skills',
        placeholder: 'React, TypeScript, Accessibility, Figma',
        isLabelHidden: true,
      },
    ],
  },
  {
    id: 'links',
    chapter: 'Background',
    eyebrow: 'Almost there',
    question: (answers) => `Last one, ${getFirstName(answers) || 'friend'}. Where can people find you?`,
    hint: 'Add any that apply. Your email stays off the page until you choose to show it.',
    isOptional: true,
    fields: [
      { path: 'links.github', label: 'GitHub', placeholder: 'github.com/you', kind: 'url' },
      { path: 'links.linkedin', label: 'LinkedIn', placeholder: 'linkedin.com/in/you', kind: 'url' },
      { path: 'links.website', label: 'Website', placeholder: 'you.dev', kind: 'url' },
      {
        path: 'email',
        label: 'Contact email',
        placeholder: 'you@example.com',
        kind: 'email',
        autoComplete: 'email',
      },
    ],
  },
];
