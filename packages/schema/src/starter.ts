import { aiText, CONTENT_VERSION, DEFAULT_STACK_LABEL, type PortfolioContent } from './content';

/**
 * Example content: a full, well-written portfolio used to preview templates and as a starting
 * point. It is an example, not a claim about anyone, and none of it is locked.
 */
export function createDemoContent(): PortfolioContent {
  return {
    version: CONTENT_VERSION,
    basics: {
      name: 'Shivam',
      role: 'Frontend engineer',
      headline: aiText('I make slow products feel instant.'),
      bio: aiText(
        'I am a frontend engineer who cares about the half second between a tap and a result. I work across design and engineering to ship interfaces that are fast, accessible and easy to change.',
      ),
      location: 'Bengaluru',
      email: 'hello@example.com',
      availability: 'Open to new work',
      links: [
        { id: 'link-github', label: 'GitHub', url: 'https://github.com/' },
        { id: 'link-linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/' },
      ],
    },
    projects: [
      {
        id: 'project-checkout',
        title: aiText('Rebuilding checkout for speed'),
        role: 'Lead frontend engineer',
        year: '2025',
        stackLabel: DEFAULT_STACK_LABEL,
        stack: ['React', 'Next.js', 'TypeScript'],
        highlights: [
          aiText('Moved checkout rendering to the server and split the payment form from the page shell.'),
          aiText('Cut the JavaScript sent to the page by 60%.'),
          aiText('Load time fell from 3.8 to 1.1 seconds, and drop-off fell by 20%.'),
        ],
        subsections: [
          {
            id: 'project-checkout-problem',
            heading: 'The problem',
            body: aiText(
              'Checkout took almost four seconds to load on a mid-range phone, and mobile buyers were leaving before they could pay.',
            ),
          },
        ],
        url: '',
      },
      {
        id: 'project-design-system',
        title: aiText('A design system teams actually use'),
        role: 'Frontend engineer',
        year: '2024',
        stackLabel: 'Tools',
        stack: ['React', 'Tailwind CSS', 'Storybook', 'Figma'],
        highlights: [
          aiText('Built a token-based component library with the design team.'),
          aiText('Documented every component with live examples, then migrated one team at a time.'),
          aiText('All four product teams adopted it within two quarters.'),
        ],
        subsections: [],
        url: '',
      },
      {
        id: 'project-accessibility',
        title: aiText('Making search usable by keyboard'),
        role: 'Frontend engineer',
        year: '2023',
        stackLabel: DEFAULT_STACK_LABEL,
        stack: ['TypeScript', 'ARIA', 'Playwright'],
        highlights: [
          aiText('Rebuilt the search results as a proper listbox with full keyboard support.'),
          aiText('Added automated accessibility checks to every pull request.'),
        ],
        subsections: [],
        url: '',
      },
    ],
    experience: [
      {
        id: 'experience-current',
        company: 'Northwind',
        role: 'Senior frontend engineer',
        period: '2023 to now',
        stackLabel: DEFAULT_STACK_LABEL,
        stack: ['React', 'Next.js', 'GraphQL'],
        highlights: [
          aiText('Own the performance budget for the customer-facing web app.'),
          aiText('Mentor three engineers and run the weekly frontend review.'),
        ],
      },
      {
        id: 'experience-previous',
        company: 'Bluepeak',
        role: 'Frontend engineer',
        period: '2020 to 2023',
        stackLabel: DEFAULT_STACK_LABEL,
        stack: ['Vue', 'TypeScript'],
        highlights: [aiText('Shipped the first version of the mobile web checkout.')],
      },
    ],
    skills: [
      { id: 'skills-frontend', group: 'Frontend', items: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS'] },
      { id: 'skills-quality', group: 'Quality', items: ['Accessibility', 'Performance', 'Testing'] },
      { id: 'skills-tools', group: 'Tools', items: ['Figma', 'Git', 'Vercel'] },
    ],
    education: [
      {
        id: 'education-degree',
        school: 'University name',
        qualification: 'BSc Computer Science',
        period: '2016 to 2020',
      },
    ],
    contact: {
      showEmail: true,
      invitation: 'Have a project where speed matters? I would like to hear about it.',
    },
    sections: [
      { id: 'about', isVisible: true },
      { id: 'projects', isVisible: true },
      { id: 'experience', isVisible: true },
      { id: 'skills', isVisible: true },
      { id: 'education', isVisible: true },
      { id: 'contact', isVisible: true },
    ],
  };
}

type StarterInput = {
  /** The account holder's name. Falls back to a neutral placeholder. */
  name: string;
  email: string;
};

/** The example content with the account holder's name and email, for a portfolio started blank. */
export function createStarterContent({ name, email }: StarterInput): PortfolioContent {
  const content = createDemoContent();
  return { ...content, basics: { ...content.basics, name: name.trim() || 'Your name', email } };
}
