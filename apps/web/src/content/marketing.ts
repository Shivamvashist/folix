/**
 * All copy for the marketing pages. Sections in src/components/marketing render this data
 * and hold no sentences of their own, so wording changes never touch layout code.
 *
 * Copy rules (docs/rules/03-frontend.md): describe only what the product does, no invented
 * numbers, customers or quotes. Sample content is fictional and labelled as an example.
 */

export const HERO = {
  eyebrow: 'AI portfolio builder',
  titleLead: 'Your career,',
  /** Shown struck out: what most portfolios do. Hidden from screen readers. */
  titleStruck: 'listed.',
  titleAccent: 'written well.',
  struckNote: 'too generic',
  description:
    'Give Folix your details once, by form, CV or a short interview. Get a written, designed and editable portfolio at your own URL, in minutes.',
  primaryCta: 'Build my portfolio',
  secondaryCta: 'See how it works',
  footnote: 'Free to start. Your edits are never overwritten.',
  deskHint: 'pick these up',
} as const;

export const NAV_LINKS = [
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Principles', href: '#principles' },
] as const;

/** Who Folix writes for. Scrolls past under the hero. */
export const MARQUEE_ITEMS = [
  'Frontend engineers',
  'Product designers',
  'Data analysts',
  'Students',
  'Freelancers',
  'Career changers',
  'Backend engineers',
  'Researchers',
] as const;

export type IntakePathIcon = 'form' | 'upload' | 'interview';

export const INTAKE = {
  eyebrow: 'Three ways in',
  title: 'Start from whatever you already have.',
  description: 'Every path ends in the same place: one master profile of facts about your work.',
  paths: [
    {
      icon: 'form',
      name: 'Quick form',
      time: 'About 5 minutes',
      description: 'Name, role, experience, projects and links. The fastest route when you know what to say.',
    },
    {
      icon: 'upload',
      name: 'CV upload',
      time: 'About 2 minutes',
      description:
        'Drop in a PDF or DOCX. Folix extracts the details and shows them to you to confirm before anything is written.',
    },
    {
      icon: 'interview',
      name: 'AI interview',
      time: '8 to 12 questions',
      description:
        'Short questions with follow-ups when an answer is vague, so outcomes and your own role make it onto the page.',
    },
  ],
} as const satisfies {
  eyebrow: string;
  title: string;
  description: string;
  paths: readonly { icon: IntakePathIcon; name: string; time: string; description: string }[];
};

export type ProcessStepId = 'intake' | 'gaps' | 'generate' | 'edit' | 'publish';

export const PROCESS = {
  eyebrow: 'How it works',
  title: 'From raw details to a live site.',
  aside: 'Five steps, a few minutes',
  steps: [
    {
      id: 'intake',
      name: 'Intake',
      description: 'Share your details by form, CV or interview. All three build the same profile.',
    },
    {
      id: 'gaps',
      name: 'Gap check',
      description: 'Folix lists what is thin or missing, such as a project with no outcome. Answer or skip.',
    },
    {
      id: 'generate',
      name: 'Generate',
      description: 'Headline, bio, project write-ups and experience bullets stream into a live preview.',
    },
    {
      id: 'edit',
      name: 'Edit',
      description: 'Edit text in place, reorder or hide sections, switch template, or ask for a rewrite.',
    },
    {
      id: 'publish',
      name: 'Publish',
      description: 'Claim your URL and publish. The public page changes only when you press Publish.',
    },
  ],
} as const satisfies {
  eyebrow: string;
  title: string;
  aside: string;
  steps: readonly { id: ProcessStepId; name: string; description: string }[];
};

export type FeatureId = 'caseStudy' | 'audiences' | 'templates' | 'rewrite' | 'share' | 'analytics';

export const FEATURES = {
  eyebrow: 'Why Folix',
  title: 'Most builders parse a CV into a template and stop.',
  description: 'Folix competes on the quality of the writing, and on what one profile can produce.',
  items: [
    {
      id: 'caseStudy',
      name: 'Projects told your way',
      description:
        'Short points by default, your tools right under the title, and your own sections when a project deserves the full story.',
      isWide: true,
    },
    {
      id: 'audiences',
      name: 'One profile, two audiences',
      description: 'A second portfolio from the same facts, written for a different role.',
      isWide: false,
    },
    {
      id: 'templates',
      name: 'Switch templates, keep every edit',
      description: 'Content is stored apart from design, so a new look never costs you your wording.',
      isWide: false,
    },
    {
      id: 'rewrite',
      name: 'Rewrite one section at a time',
      description: 'Shorter, more formal or more technical. Compare, then accept or discard.',
      isWide: false,
    },
    {
      id: 'share',
      name: 'Share-ready by default',
      description: 'A social preview image, search metadata and structured data with every portfolio.',
      isWide: false,
    },
    {
      id: 'analytics',
      name: 'See what gets read',
      description: 'Views, referrers and which project links were clicked, with nothing to set up.',
      isWide: true,
    },
  ],
} as const satisfies {
  eyebrow: string;
  title: string;
  description: string;
  items: readonly { id: FeatureId; name: string; description: string; isWide: boolean }[];
};

export const PRINCIPLES = {
  eyebrow: 'Two rules we do not break',
  items: [
    {
      title: 'The AI never invents facts.',
      description:
        'It rewrites, structures and sharpens what you gave it. Where detail is missing, such as an outcome or a number, it asks you or marks a gap for you to fill.',
    },
    {
      title: 'Your edits always win.',
      description:
        'Anything you have edited is locked against regeneration until you unlock it. Switching template or asking for a rewrite never touches it.',
    },
  ],
} as const;

export const FINAL_CTA = {
  note: 'your turn',
  titleLead: 'Your work deserves better than',
  titleAccent: 'a bullet list.',
  description: 'Give Folix your details once and see the first draft in minutes.',
  cta: 'Build my portfolio',
} as const;

export const FOOTER = {
  taglineLead: 'Portfolios that are written,',
  taglineMuted: 'not just formatted.',
  brandNote: 'Made to be read.',
  credit: 'Designed and built by Shivam.',
  badgeNote: 'drag me',
  ctaLead: 'Your details, once.',
  ctaStrong: 'A portfolio in minutes.',
  cta: 'Start free',
  columns: {
    product: 'Product',
    account: 'Account',
  },
  signIn: 'Sign in',
  start: 'Create a portfolio',
} as const;

/** The sample profile used in illustrations. The work details are invented, shown only as an example. */
export const SAMPLE = {
  slug: 'folix/shivam',
  name: 'Shivam',
  headline: 'Frontend engineer who makes slow products feel instant.',
  cvFileName: 'cv-final-v3.pdf',
  cvLines: ['Responsible for checkout page improvements', 'Worked with the team on performance'],
  interviewQuestion: 'What changed because of that project?',
  interviewAnswer: 'Checkout loaded in 1.1s instead of 3.8s, and drop-off fell by a fifth.',
  project: {
    label: 'Case study',
    title: 'Rebuilding checkout for speed',
    sections: [
      { label: 'Problem', text: 'A 3.8s checkout was losing mobile buyers.' },
      { label: 'What I did', text: 'Moved rendering to the server and cut the bundle by 60%.' },
      { label: 'Result', text: 'Load time down to 1.1s. Drop-off down 20%.' },
    ],
    stack: ['React', 'Next.js', 'TypeScript'],
  },
  gapQuestion: 'This project has no outcome yet. What changed because of it?',
  lockLabel: 'Your edit, locked',
  liveLabel: 'Live',
  writtenLabel: 'Written by Folix',
  exampleLabel: 'Example profile',
} as const;
