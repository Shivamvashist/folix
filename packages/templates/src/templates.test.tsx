import {
  aiText,
  createDemoContent,
  LIST_LIMITS,
  type PortfolioContent,
  portfolioContentSchema,
  SECTION_IDS,
  setSectionVisibility,
  setShowEmail,
  toPublicContent,
} from '@folix/schema';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { ALL_COMPONENTS } from './all-components';
import { TEMPLATES } from './registry';
import { DEMO_UI, STATIC_UI } from './static-ui';
import type { TemplateDefinition, TemplateUi } from './types';

function render({ id }: TemplateDefinition, content: PortfolioContent, ui = STATIC_UI): string {
  const Component = ALL_COMPONENTS[id];
  return renderToStaticMarkup(<Component content={content} theme={{ accent: 'lime' }} ui={ui} />);
}

/** Every field as the editor has it, with its path in the markup. */
const EDITING_UI: TemplateUi = {
  isEditing: true,
  messages: DEMO_UI.messages,
  Text: ({ as: Tag = 'span', path, value, placeholder }) => (
    <Tag data-path={path}>{value || placeholder}</Tag>
  ),
  ItemActions: ({ list, index }) => <i data-item={`${list}.${index}`} />,
  AddItem: ({ list }) => <b data-add={list} />,
};

/** Everything a visitor or a search engine can read in the page, without the markup around it. */
function readPage(template: TemplateDefinition, content: PortfolioContent): string {
  return squash(
    render(template, content)
      .replace(/<style[^>]*>.*?<\/style>/gs, ' ')
      .replace(/<[^>]+>/g, '')
      .replace(/&#x27;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&'),
  );
}

/** Templates may break lines or set letters one by one, so spaces do not count. */
const squash = (text: string) => text.replace(/\s+/g, '').toLowerCase();

/** The words an owner wrote, except years and links, which templates may show in their own way. */
function collectWords(content: PortfolioContent): string[] {
  const { basics, projects, experience, skills, education, contact } = content;
  return [
    basics.name,
    basics.role,
    basics.headline.text,
    basics.bio.text,
    ...projects.flatMap((project) => [
      project.title.text,
      ...project.highlights.map((point) => point.text),
      ...project.subsections.flatMap((part) => [part.heading, part.body.text]),
      ...project.stack,
    ]),
    ...experience.flatMap((job) => [job.company, job.role, ...job.highlights.map((point) => point.text)]),
    ...skills.flatMap((group) => [group.group, ...group.items]),
    ...education.flatMap((item) => [item.qualification, item.school]),
    contact.invitation,
    basics.email,
  ].filter((text) => text.trim() !== '');
}

/** As much as a portfolio can hold, with text that would break careless markup. */
function createFullContent(): PortfolioContent {
  const demo = createDemoContent();
  const [project, job, group, school] = [
    demo.projects[0],
    demo.experience[0],
    demo.skills[0],
    demo.education[0],
  ];
  if (!project || !job || !group || !school) throw new Error('The example fills every section');
  const points = Array.from({ length: LIST_LIMITS.highlights }, (_, at) =>
    aiText(`Point ${at}: <b> & "quotes"`),
  );
  return portfolioContentSchema.parse({
    ...demo,
    basics: {
      ...demo.basics,
      name: 'Shivam Venkatanarasimharajuvaripeta the Third of Bengaluru, Karnataka & India',
    },
    projects: Array.from({ length: 12 }, (_, at) => ({
      ...project,
      id: `project-${at}`,
      title: aiText(`Project ${at} with a title that goes on for longer than anyone would sensibly write it`),
      stack: Array.from({ length: LIST_LIMITS.stack }, (_unused, tool) => `Tool ${at} ${tool}`),
      highlights: points,
      subsections: Array.from({ length: LIST_LIMITS.subsections }, (_unused, part) => ({
        id: `part-${at}-${part}`,
        heading: `Part ${at} ${part}`,
        body: aiText('What happened. '.repeat(20).trim()),
      })),
    })),
    experience: Array.from({ length: 12 }, (_, at) => ({
      ...job,
      id: `job-${at}`,
      company: `Company ${at}`,
      highlights: points,
    })),
    skills: Array.from({ length: 8 }, (_, at) => ({ ...group, id: `group-${at}`, group: `Group ${at}` })),
    education: Array.from({ length: 6 }, (_, at) => ({
      ...school,
      id: `school-${at}`,
      school: `School ${at}`,
    })),
  });
}

/** The least that can be published: a name and one sentence. */
function createThinContent(): PortfolioContent {
  const demo = createDemoContent();
  return portfolioContentSchema.parse({
    ...demo,
    basics: {
      ...demo.basics,
      role: '',
      bio: aiText(''),
      location: '',
      email: '',
      availability: '',
      links: [],
    },
    projects: [],
    experience: [],
    skills: [],
    education: [],
    contact: { showEmail: false, invitation: '' },
  });
}

const WAYS_TO_HIDE: [string, PortfolioContent][] = [
  ['everything shown', createDemoContent()],
  ['the address switched off', setShowEmail(createDemoContent(), false)],
  ...SECTION_IDS.map((id): [string, PortfolioContent] => [
    `${id} hidden`,
    setSectionVisibility(createDemoContent(), id, false),
  ]),
];

describe.each(Object.values(TEMPLATES).map((template) => [template.name, template] as const))(
  '%s',
  (_name, template) => {
    it.each([
      ['the example', createDemoContent],
      ['as much as a portfolio can hold', createFullContent],
    ])('has every word of %s in the page itself', (_label, create) => {
      const content = create();
      const page = readPage(template, content);
      const missing = collectWords(content).filter((text) => !page.includes(squash(text)));
      expect(missing).toEqual([]);
    });

    it('renders the least that can be published', () => {
      const content = createThinContent();
      const page = readPage(template, content);
      expect(page).toContain('shivam');
      expect(page).toContain(squash(content.basics.headline.text));
      expect(page).not.toMatch(/undefined|\bnull\b|nan%|\[object/);
    });

    it('leaves hidden sections out', () => {
      const content = SECTION_IDS.filter((id) => id !== 'about').reduce(
        (shown, id) => setSectionVisibility(shown, id, false),
        createDemoContent(),
      );
      const page = readPage(template, content);
      expect(page).not.toContain('northwind');
      expect(page).not.toContain('universityname');
      expect(page).not.toContain(squash('Rebuilding checkout for speed'));
    });

    it('lets the owner edit every field and list', () => {
      const markup = render(template, createDemoContent(), EDITING_UI);
      const fields = ['basics.name', 'basics.headline', 'basics.bio', 'basics.availability', 'basics.email'];
      const rows = ['title', 'year', 'role', 'url', 'stack', 'stackLabel', 'highlights.0'];
      const jobs = ['company', 'role', 'period', 'stack', 'stackLabel', 'highlights.0'];
      const paths = [
        ...fields,
        'basics.role',
        'basics.location',
        'contact.invitation',
        ...rows.map((field) => `projects.0.${field}`),
        ...jobs.map((field) => `experience.0.${field}`),
        ...['group', 'items'].map((field) => `skills.0.${field}`),
        ...['qualification', 'school', 'period'].map((field) => `education.0.${field}`),
      ];
      expect(paths.filter((path) => !markup.includes(`data-path="${path}"`))).toEqual([]);
      const lists = ['projects', 'experience', 'skills', 'education', 'basics.links'];
      expect(lists.filter((list) => !markup.includes(`data-add="${list}"`))).toEqual([]);
      expect(lists.filter((list) => !markup.includes(`data-item="${list}.0"`))).toEqual([]);
    });

    it('has one main title, with or without a headline', () => {
      const demo = createDemoContent();
      const silent = { ...demo, basics: { ...demo.basics, headline: aiText('') } };
      for (const content of [demo, silent, createThinContent()])
        expect(render(template, content).match(/<h1[\s>]/g)).toHaveLength(1);
    });

    it('has a message box only when the owner takes messages', () => {
      expect(render(template, createDemoContent(), DEMO_UI)).toContain('<textarea');
      expect(render(template, createDemoContent())).not.toContain('<textarea');
      const hidden = setSectionVisibility(createDemoContent(), 'contact', false);
      expect(render(template, hidden, DEMO_UI)).not.toContain('<textarea');
    });

    it('takes repeated words, emoji and scripts of every kind', () => {
      const report = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const demo = createDemoContent();
      const [project, group] = [demo.projects[0], demo.skills[0]];
      if (!project || !group) throw new Error('The example fills every section');
      for (const name of ['शिवम', 'شيفام', '👩🏽‍🚀 Shivam', '志'.repeat(12)]) {
        const content = {
          ...demo,
          basics: { ...demo.basics, name },
          projects: [{ ...project, stack: ['React', 'React'] }],
          skills: [{ ...group, items: ['SQL', 'SQL'] }],
        };
        expect(readPage(template, content)).toContain(squash(name));
      }
      expect(report.mock.calls).toEqual([]);
      report.mockRestore();
    });

    // The public page gets cleaned content, the editor the whole of it. Both must look the same.
    it.each(WAYS_TO_HIDE)('looks the same to a visitor as to its owner: %s', (_label, content) => {
      expect(render(template, toPublicContent(content))).toBe(render(template, content));
    });
  },
);
