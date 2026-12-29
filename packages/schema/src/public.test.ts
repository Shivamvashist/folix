import { describe, expect, it } from 'vitest';

import {
  aiText,
  type PortfolioContent,
  portfolioContentSchema,
  SECTION_IDS,
  type SectionId,
  userText,
} from './content';
import { setSectionVisibility, setShowEmail } from './edit';
import { toPublicContent } from './public';
import { createDemoContent } from './starter';

const hide = (content: PortfolioContent, ...ids: SectionId[]) =>
  ids.reduce((rest, id) => setSectionVisibility(rest, id, false), content);

/** Everything a visitor could read in the data behind the page. */
const read = (content: PortfolioContent) => JSON.stringify(toPublicContent(content));

describe('toPublicContent', () => {
  const demo = createDemoContent();

  it('keeps every word the owner shows', () => {
    const text = (value: unknown): unknown =>
      JSON.parse(JSON.stringify(value).replace(/"source":"\w+","locked":\w+/g, '"source":"","locked":""'));
    expect(text(toPublicContent(demo))).toEqual(text(demo));
  });

  it('gives back content that still fits the schema', () => {
    expect(portfolioContentSchema.safeParse(toPublicContent(demo)).success).toBe(true);
    expect(portfolioContentSchema.safeParse(toPublicContent(hide(demo, ...SECTION_IDS))).success).toBe(true);
  });

  it.each([
    ['about', demo.basics.bio.text],
    ['projects', demo.projects[0]?.title.text],
    ['experience', demo.experience[0]?.company],
    ['skills', demo.skills[0]?.items[0]],
    ['education', demo.education[0]?.school],
    ['contact', demo.contact.invitation],
  ] as const)('takes the words of a hidden section out: %s', (id, words) => {
    if (!words) throw new Error(`The example has nothing in ${id}`);
    // The same tool can stand in a project and under skills, so only this section is looked at.
    const alone = hide(demo, ...SECTION_IDS.filter((other) => other !== id));
    expect(read(alone)).toContain(words);
    expect(read(hide(alone, id))).not.toContain(words);
  });

  it('keeps the email address back unless the contact section shows it', () => {
    const { email } = demo.basics;
    expect(read(demo)).toContain(email);
    expect(read(setShowEmail(demo, false))).not.toContain(email);
    expect(read(hide(demo, 'contact'))).not.toContain(email);
  });

  it('does not tell which words the AI wrote or which are locked', () => {
    const [project] = demo.projects;
    if (!project) throw new Error('The example has a project');
    const written = (words: typeof aiText): PortfolioContent => ({
      ...demo,
      basics: { ...demo.basics, headline: words('A headline'), bio: words('A few words') },
      projects: [
        {
          ...project,
          title: words('A project'),
          highlights: [words('A point')],
          subsections: [{ id: 'part', heading: 'The problem', body: words('A story') }],
        },
      ],
      experience: demo.experience.map((job) => ({ ...job, highlights: [words('A result')] })),
    });
    expect(read(written(aiText))).toBe(read(written(userText)));
  });

  it('leaves out what was added and never filled in', () => {
    const [project, group] = [demo.projects[0], demo.skills[0]];
    if (!project || !group) throw new Error('The example fills every section');
    const blank = { ...project, id: 'blank', title: aiText(' '), year: '', role: '', url: '' };
    const content: PortfolioContent = {
      ...demo,
      projects: [project, { ...blank, stack: [], highlights: [aiText('')], subsections: [] }],
      skills: [{ ...group, items: [...group.items, ' '] }],
      education: [],
    };
    const shown = toPublicContent(content);
    expect(shown.projects.map(({ id }) => id)).toEqual([project.id]);
    expect(shown.skills[0]?.items).toEqual(group.items);
    expect(shown.sections.find(({ id }) => id === 'education')?.isVisible ?? false).toBe(false);
  });
});
