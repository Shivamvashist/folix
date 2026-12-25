/**
 * All copy for the marketing pages. Sections in src/components/marketing render this data
 * and hold no sentences of their own, so wording changes never touch layout code.
 *
 * Copy rules (docs/rules/03-frontend.md): describe only what the product does, no invented
 * numbers, customers or quotes. Sample content is fictional and labelled as an example. The AI
 * (writing, rewriting, the interview) is not built yet, so nothing here mentions it.
 */

export const HERO = {
  eyebrow: 'Portfolio builder',
  titleLead: 'Your career,',
  /** Shown struck out: what most portfolios do. Hidden from screen readers. */
  titleStruck: 'listed.',
  titleAccent: 'written well.',
  struckNote: 'too generic',
  description:
    'Answer a few good questions or upload your CV. Get a designed, editable portfolio at your own address, in minutes.',
  primaryCta: 'Build my portfolio',
  secondaryCta: 'See how it works',
  footnote: 'Free to start. Not a word changes unless you change it.',
  deskHint: 'pick these up',
} as const;

export const NAV_LINKS = [
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Features', href: '/#features' },
  { label: 'Principles', href: '/#principles' },
] as const;

/** Who Folix is for. Scrolls past under the hero. */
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

export type IntakePathIcon = 'form' | 'upload' | 'reuse';

export const INTAKE = {
  eyebrow: 'Three ways in',
  title: 'Start from whatever you already have.',
  description: 'Every path ends in the same place: your own page, ready to edit and publish.',
  paths: [
    {
      icon: 'form',
      name: 'Quick form',
      time: 'About 5 minutes',
      description:
        'One question at a time, in plain words. It asks what changed because of your work, which is what people remember.',
    },
    {
      icon: 'upload',
      name: 'CV upload',
      time: 'About 2 minutes',
      description:
        'Drop in a PDF or Word file. Folix picks out your details, asks for what is missing, and shows you everything before it builds.',
    },
    {
      icon: 'reuse',
      name: 'A portfolio you have',
      time: 'A few clicks',
      description:
        'Already made one here? Bring its details along, leave out what does not fit, and shape the new one for someone else.',
    },
  ],
} as const satisfies {
  eyebrow: string;
  title: string;
  description: string;
  paths: readonly { icon: IntakePathIcon; name: string; time: string; description: string }[];
};

export type ProcessStepId = 'intake' | 'gaps' | 'template' | 'edit' | 'publish';

export const PROCESS = {
  eyebrow: 'How it works',
  title: 'From raw details to a live site.',
  aside: 'Five steps, a few minutes',
  steps: [
    {
      id: 'intake',
      name: 'Intake',
      description: 'Share your details by form or CV, or bring them from a portfolio you already made.',
    },
    {
      id: 'gaps',
      name: 'Fill the gaps',
      description: 'Folix asks only for what is missing, such as what a project changed. Answer or skip.',
    },
    {
      id: 'template',
      name: 'Pick a look',
      description: 'Thirteen templates, from quiet paper to a koi pond. See your own page in each one.',
    },
    {
      id: 'edit',
      name: 'Edit',
      description:
        'Click any text and change it. Reorder or hide sections, and switch template, font or colour.',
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

export type FeatureId = 'caseStudy' | 'audiences' | 'templates' | 'edit' | 'share' | 'analytics';

export const FEATURES = {
  eyebrow: 'Why Folix',
  title: 'Most builders pour a CV into a template and stop.',
  description: 'Folix asks the questions that make work interesting, then gives it a page worth remembering.',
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
      name: 'One career, two audiences',
      description: 'Start a second portfolio from the first, and shape it for a different role.',
      isWide: false,
    },
    {
      id: 'templates',
      name: 'Switch templates, keep every edit',
      description: 'Content is stored apart from design, so a new look never costs you your wording.',
      isWide: false,
    },
    {
      id: 'edit',
      name: 'Edit on the page itself',
      description: 'No forms and no guessing. Click a line, change it, undo it. It saves as you go.',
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
      name: 'Know when people visit',
      description: 'Visits by day, and messages from people who want to reach you, with nothing to set up.',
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
      title: 'We never invent facts.',
      description:
        'Everything on your page came from you. Where a detail is missing, such as a result or a number, Folix asks you or leaves it out. It never fills it in for you.',
    },
    {
      title: 'Your edits always win.',
      description:
        'Switching template, font or colour never changes your wording. And the public page changes only when you press Publish.',
    },
  ],
} as const;

export const FINAL_CTA = {
  note: 'your turn',
  titleLead: 'Your work deserves better than',
  titleAccent: 'a bullet list.',
  description: 'Give Folix your details once and see your page in minutes.',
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
    legal: 'Legal',
  },
  signIn: 'Sign in',
  start: 'Create a portfolio',
  privacy: 'Privacy policy',
  terms: 'Terms of use',
} as const;

/** The sample profile used in illustrations. The work details are invented, shown only as an example. */
export const SAMPLE = {
  slug: 'folix/shivam',
  name: 'Shivam',
  headline: 'Frontend engineer who makes slow products feel instant.',
  cvFileName: 'cv-final-v3.pdf',
  cvLines: ['Responsible for checkout page improvements', 'Worked with the team on performance'],
  questionLabel: 'Quick form',
  question: 'And what changed because of it?',
  answer: 'Checkout loaded in 1.1s instead of 3.8s, and drop-off fell by a fifth.',
  project: {
    label: 'Project',
    title: 'Rebuilding checkout for speed',
    sections: [
      { label: 'Problem', text: 'A 3.8s checkout was losing mobile buyers.' },
      { label: 'What I did', text: 'Moved rendering to the server and cut the bundle by 60%.' },
      { label: 'Result', text: 'Load time down to 1.1s. Drop-off down 20%.' },
    ],
    stack: ['React', 'Next.js', 'TypeScript'],
  },
  gapQuestion: 'What changed because of it? The result is what readers remember most.',
  editLabel: 'Your words, always',
  liveLabel: 'Live',
  madeLabel: 'Made with Folix',
  exampleLabel: 'Example profile',
} as const;
