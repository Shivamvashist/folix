import { env } from '@/env';

export const SITE = {
  name: 'Folix',
  tagline: 'Your career, written well.',
  author: 'Shivam',
  description:
    'Folix turns your career details into a designed, editable portfolio website at your own address, in a few minutes. Start from a few questions or your CV.',
  url: env.NEXT_PUBLIC_APP_URL,
  keywords: [
    'portfolio builder',
    'portfolio website',
    'developer portfolio',
    'CV to portfolio',
    'resume to website',
    'personal website builder',
    'project case study',
  ],
} as const;
