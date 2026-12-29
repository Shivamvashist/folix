import { describe, expect, it } from 'vitest';

import { portfolioContentSchema } from './content';
import {
  buildContentFromAnswers,
  createEmptyAnswers,
  getMissingRequiredFields,
  intakeAnswersSchema,
  isOutcomeVague,
} from './intake';

function fullAnswers() {
  const answers = createEmptyAnswers('shivam@example.com');
  answers.name = '  Shivam  ';
  answers.role = 'Frontend engineer';
  answers.location = 'Delhi';
  answers.headline = 'I make slow products feel instant.';
  answers.bio = 'I work across design and engineering.';
  answers.projects = [
    {
      title: 'Checkout rebuild',
      work: ['- Moved rendering to the server', '', '• Cut the bundle by 60%'].join('\n'),
      outcome: 'Down to 1.1s.',
      stack: 'React, Next.js, ',
    },
    { title: '   ', work: '', outcome: '', stack: '' },
  ];
  answers.experience = [
    { company: 'Acme', role: 'Engineer', period: '2022 to now', highlights: ['Led perf work', ' '] },
  ];
  answers.skills = 'React, TypeScript\nAccessibility';
  answers.links = { github: 'github.com/shivam', linkedin: '', website: 'javascript:alert(1)' };
  return answers;
}
import { normalizeWebAddress } from './url';

describe('buildContentFromAnswers', () => {
  it('produces valid portfolio content', () => {
    expect(portfolioContentSchema.safeParse(buildContentFromAnswers(fullAnswers())).success).toBe(true);
  });

  it('keeps the person’s words as given, unlocked text', () => {
    const content = buildContentFromAnswers(fullAnswers());
    expect(content.basics.name).toBe('Shivam');
    expect(content.basics.headline).toEqual({
      text: 'I make slow products feel instant.',
      source: 'user',
      locked: false,
    });
  });

  it('drops empty projects, empty highlights and empty list items', () => {
    const content = buildContentFromAnswers(fullAnswers());
    expect(content.projects).toHaveLength(1);
    expect(content.projects[0]?.stack).toEqual(['React', 'Next.js']);
    expect(content.projects[0]?.stackLabel).toBe('Stack');
    // Each line of work becomes a pointer, bullets stripped, and the outcome comes last.
    expect(content.projects[0]?.highlights.map((highlight) => highlight.text)).toEqual([
      'Moved rendering to the server',
      'Cut the bundle by 60%',
      'Down to 1.1s.',
    ]);
    expect(content.experience[0]?.highlights).toHaveLength(1);
    expect(content.skills[0]?.items).toEqual(['React', 'TypeScript', 'Accessibility']);
  });

  it('keeps only safe links, adding https when missing', () => {
    const content = buildContentFromAnswers(fullAnswers());
    expect(content.basics.links).toEqual([
      { id: 'link-github', label: 'GitHub', url: 'https://github.com/shivam' },
    ]);
  });

  it('hides sections with nothing in them, and builds from the bare minimum', () => {
    const answers = createEmptyAnswers();
    answers.name = 'Shivam';
    answers.role = 'Student';
    answers.headline = 'I like building things.';
    const content = buildContentFromAnswers(answers);
    expect(portfolioContentSchema.safeParse(content).success).toBe(true);
    const visible = content.sections.filter((section) => section.isVisible).map((section) => section.id);
    expect(visible).toEqual(['contact']);
    expect(content.contact.showEmail).toBe(false);
  });

  it('never invents content: every text comes from the answers or is empty', () => {
    const content = buildContentFromAnswers(createEmptyAnswers());
    expect(content.basics.headline.text).toBe('');
    expect(content.basics.bio.text).toBe('');
    expect(content.projects).toEqual([]);
  });
});

describe('getMissingRequiredFields', () => {
  it('lists empty required answers in order', () => {
    const answers = createEmptyAnswers();
    answers.role = 'Designer';
    answers.headline = '   ';
    expect(getMissingRequiredFields(answers)).toEqual(['name', 'headline']);
    expect(getMissingRequiredFields(fullAnswers())).toEqual([]);
  });
});

describe('isOutcomeVague', () => {
  it('flags outcomes without a number', () => {
    expect(isOutcomeVague('It went well.')).toBe(true);
    expect(isOutcomeVague('Drop-off fell by 20%.')).toBe(false);
    expect(isOutcomeVague('')).toBe(false);
  });
});

describe('normalizeWebAddress', () => {
  it.each([
    ['github.com/me', 'https://github.com/me'],
    ['https://example.com', 'https://example.com/'],
    ['', ''],
    ['javascript:alert(1)', ''],
    ['not a url', ''],
    ['localhost', ''],
  ])('%s becomes %s', (input, expected) => {
    expect(normalizeWebAddress(input)).toBe(expected);
  });
});

describe('intakeAnswersSchema', () => {
  it('rejects unknown keys', () => {
    expect(intakeAnswersSchema.safeParse({ ...createEmptyAnswers(), userId: 'x' }).success).toBe(false);
  });
});
