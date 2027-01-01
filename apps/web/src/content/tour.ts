import type { PortfolioContent } from '@folix/schema';

/**
 * Words and example details for the public tour at `/how-it-works`. The example is Shivam, blown up
 * on purpose: the page says so while the CV is read and above the finished page, and it has to keep
 * saying so.
 *
 * Nothing here may load Zod in a visitor's browser (decision 185): types only from the schema.
 */
export const TOUR = {
  /** Not from SITE: that file reads the settings, and the settings check is Zod. */
  home: 'Folix home',
  steps: { drop: 'Drop', read: 'Read', taste: 'Taste', build: 'Build', page: 'Your page' },
  drop: {
    title: 'Every portfolio starts as a CV.',
    lead: 'Folix turns a CV into a portfolio website you can edit and publish. Feed it this one and see.',
    button: 'Drop the CV',
    status: 'The CV is falling into the machine.',
    hint: 'or pull it down',
  },
  scan: {
    title: 'First, it reads every line.',
    titleDone: 'Everything it needs, found.',
    lead: 'Names, jobs, projects, skills. You check it all before anything is built.',
    fileName: 'shivam-cv-final-final.pdf',
    disclaimer: 'Shivam is real. The jobs are not.',
    foundLabel: 'What Folix found in the example CV',
    foundProjects: 'Folix and two cooler ones',
    foundSkills: 'React, Motion, Exiting Vim',
    continue: 'Pick a taste',
  },
  tastes: {
    title: 'Pick a taste.',
    lead: 'The words stay the same. Everything around them changes.',
    surprise: 'Surprise me',
  },
  build: {
    captions: ['Taking the CV apart', 'Trying a few looks on', 'This one fits'],
    status: 'Building the example page',
  },
  page: {
    label: 'Example page, exaggerated on purpose',
    shortLabel: 'Example',
    ready: 'The example page is ready. Scroll to look around.',
  },
  failed: { title: 'That page did not load.', body: 'Check your connection, then try once more.' },
  skip: 'Skip',
  again: 'Another taste',
  outro: {
    note: 'your turn',
    title: ['That was', 'one CV.'],
    steps: [
      {
        name: 'It reads what you have',
        text: 'Upload a CV or answer a few questions. Folix picks out the details and asks only for what is missing.',
      },
      {
        name: 'You check every word',
        text: 'Pick a template, then click any line to change it. Switching the look keeps your wording.',
      },
      {
        name: 'You press Publish',
        text: 'Your page goes live at its own address. You can see visits, and people can write to you from it.',
      },
    ],
    /** While premium is switched off: four of the five tastes cannot be picked yet. */
    soon: 'Some of the looks in this tour are coming soon.',
  },
  /** Where the tour leads: to an account, or back to the waitlist for somebody who came from there. */
  endings: {
    account: {
      lead: 'Yours takes a few minutes, and nothing goes online until you say so.',
      barCta: 'Build mine',
      cta: 'Build my portfolio',
      more: 'What else it does',
    },
    waitlist: {
      lead: 'Yours could be next. Join the waitlist and we write to you as soon as Folix opens.',
      barCta: 'Join the waitlist',
      cta: 'Join the waitlist',
      more: null,
    },
  },
} as const;

export type TourEnding = keyof typeof TOUR.endings;

const say = (text: string) => ({ text, source: 'user' as const, locked: false });
const STACK = 'Stack';

export const TOUR_CONTENT: PortfolioContent = {
  version: 2,
  basics: {
    name: 'Shivam',
    role: 'Founder and full-stack engineer',
    headline: say('Crazy MF who ships on Fridays.'),
    bio: say(
      'I build things on the internet from Delhi, mostly at 2 am, mostly on purpose. I have strong opinions about buttons, a soft spot for tiny animations, and a to-do list that is afraid of me.',
    ),
    location: 'Delhi, India',
    email: 'hello@example.com',
    availability: 'Open to wild ideas',
    links: [
      { id: 'link-github', label: 'GitHub', url: 'https://github.com/' },
      { id: 'link-linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/' },
    ],
  },
  projects: [
    {
      id: 'project-folix',
      title: say('Folix'),
      role: 'Founder, designer and night shift',
      year: '2026',
      stackLabel: STACK,
      stack: ['Next.js', 'React', 'TypeScript', 'Postgres'],
      highlights: [
        say('Turns a CV into a page people actually finish reading.'),
        say('A whole wardrobe of templates. One of them has fish.'),
        say('You are looking at it right now, which is very meta of you.'),
      ],
      subsections: [
        {
          id: 'project-folix-why',
          heading: 'Why it exists',
          body: say(
            'My own portfolio had been "nearly done" for four years. Building a whole company turned out to be the faster way to finish it.',
          ),
        },
      ],
      url: '',
    },
    {
      id: 'project-cool',
      title: say('Really Cool Project'),
      role: 'Chief of cool',
      year: '2025',
      stackLabel: STACK,
      stack: ['Rust', 'WebGL', 'Confidence'],
      highlights: [
        say('Does exactly what the name says.'),
        say('Voted coolest project of the year by a jury of me.'),
        say('Nobody has dared to ask what it does.'),
      ],
      subsections: [],
      url: '',
    },
    {
      id: 'project-cooler',
      title: say('Even Cooler Project'),
      role: 'Same guy, better jacket',
      year: '2024',
      stackLabel: STACK,
      stack: ['Python', 'Redis', 'Chai'],
      highlights: [
        say('A sequel that is better than the original. It happens.'),
        say('Runs on one tiny server and a very good playlist.'),
      ],
      subsections: [],
      url: '',
    },
  ],
  experience: [
    {
      id: 'experience-google',
      company: 'Google',
      role: 'Chief Speed Officer',
      period: '2024 to now',
      stackLabel: STACK,
      stack: ['Go', 'TypeScript', 'Espresso'],
      highlights: [
        say('Made search results arrive just before the question does.'),
        say('Runs the weekly meeting about having fewer meetings.'),
      ],
    },
    {
      id: 'experience-microsoft',
      company: 'Microsoft',
      role: 'Senior Wizard of Buttons',
      period: '2021 to 2024',
      stackLabel: STACK,
      stack: ['C#', 'React', 'Patience'],
      highlights: [
        say('Moved one button two pixels to the left. Morale rose on three continents.'),
        say('Taught Clippy to wait until he is asked.'),
      ],
    },
  ],
  skills: [
    { id: 'skills-build', group: 'Building', items: ['React', 'Next.js', 'TypeScript', 'Postgres'] },
    { id: 'skills-taste', group: 'Taste', items: ['Motion', 'Typography', 'Tiny details'] },
    { id: 'skills-powers', group: 'Superpowers', items: ['Naming things', 'Exiting Vim', 'Friday deploys'] },
  ],
  education: [
    {
      id: 'education-degree',
      school: 'University of 2 am, Delhi',
      qualification: 'BTech in Figuring It Out',
      period: '2017 to 2021',
    },
  ],
  contact: { showEmail: true, invitation: 'Got an idea that sounds slightly unreasonable? Perfect.' },
  sections: [
    { id: 'about', isVisible: true },
    { id: 'projects', isVisible: true },
    { id: 'experience', isVisible: true },
    { id: 'skills', isVisible: true },
    { id: 'education', isVisible: true },
    { id: 'contact', isVisible: true },
  ],
};
