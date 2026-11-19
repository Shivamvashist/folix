import { env } from '@/env';

export const SITE = {
  name: 'Folix',
  tagline: 'Your career, written well.',
  author: 'Shivam',
  description:
    'Folix turns your career details into a written, designed and editable portfolio website at your own URL, in a few minutes. Start from a form, your CV or a short AI interview.',
  url: env.NEXT_PUBLIC_APP_URL,
  keywords: [
    'portfolio builder',
    'AI portfolio builder',
    'portfolio website',
    'developer portfolio',
    'CV to portfolio',
    'resume to website',
    'personal website builder',
    'project case study',
  ],
} as const;
