import { intakeAnswersSchema } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { extractFromCvText as extract } from './extract-from-text';

const extractFromCvText = (text: string, email?: string) => extract({ text }, email);

const SAMPLE_CV = `
Shivam Sharma
Frontend Engineer
shivam@example.com | +91 98765 43210 | github.com/shivam | linkedin.com/in/shivam-s
12 Park Street, Kolkata

Summary
Frontend engineer who makes slow products feel instant. I work across design and engineering to ship fast, accessible interfaces.

Experience
Senior Frontend Engineer at Acme Corp   Jan 2023 - Present
• Cut checkout load time from 3.8s to 1.1s by moving rendering to the server
• Mentored three engineers
Frontend Developer | Beta Labs   2020 – 2022
• Built the design system used by four teams

Skills
Languages: TypeScript, JavaScript, SQL
React, Next.js, Tailwind CSS

Projects
Checkout rebuild
• Checkout was losing mobile buyers
• Moved rendering to the server

Education
B.Tech Computer Science 2016 - 2020
Indian Institute of Technology Delhi
`;

describe('extractFromCvText', () => {
  const { answers, found } = extractFromCvText(SAMPLE_CV, 'account@example.com');

  it('returns valid intake answers', () => {
    expect(intakeAnswersSchema.safeParse(answers).success).toBe(true);
  });

  it('finds name, role and contact details', () => {
    expect(answers.name).toBe('Shivam Sharma');
    expect(answers.role).toBe('Frontend Engineer');
    expect(answers.email).toBe('shivam@example.com');
    expect(answers.links.github).toBe('github.com/shivam');
    expect(answers.links.linkedin).toBe('linkedin.com/in/shivam-s');
  });

  it('takes the headline and bio from the summary', () => {
    expect(answers.headline).toBe('Frontend engineer who makes slow products feel instant.');
    expect(answers.bio).toContain('accessible interfaces');
  });

  it('reads jobs from year ranges, with role, company and highlights', () => {
    expect(answers.experience).toHaveLength(2);
    expect(answers.experience[0]).toMatchObject({
      role: 'Senior Frontend Engineer',
      company: 'Acme Corp',
      period: 'Jan 2023 to Present',
    });
    expect(answers.experience[0]?.highlights).toHaveLength(2);
    expect(answers.experience[1]).toMatchObject({ role: 'Frontend Developer', company: 'Beta Labs' });
  });

  it('keeps skills in their groups', () => {
    expect(answers.skills).toBe('React, Next.js, Tailwind CSS\nLanguages: TypeScript, JavaScript, SQL');
  });

  it('reads projects and education', () => {
    expect(answers.projects[0]).toMatchObject({
      title: 'Checkout rebuild',
      work: ['Checkout was losing mobile buyers', 'Moved rendering to the server'].join('\n'),
    });
    expect(answers.education[0]).toMatchObject({
      qualification: 'B.Tech Computer Science',
      school: 'Indian Institute of Technology Delhi',
    });
  });

  it('never reads phone numbers or street addresses', () => {
    const everything = JSON.stringify(answers);
    expect(everything).not.toContain('98765');
    expect(everything).not.toContain('Park Street');
  });

  it('reports what it found', () => {
    expect(found).toEqual(
      expect.arrayContaining([
        'name',
        'role',
        'headline',
        'email',
        'links',
        'skills',
        'experience',
        'education',
        'projects',
      ]),
    );
  });

  it('leaves answers empty rather than guessing', () => {
    const result = extractFromCvText('just some words without any structure at all, nothing more', 'a@b.co');
    expect(result.answers.name).toBe('');
    expect(result.answers.role).toBe('');
    expect(result.answers.email).toBe('a@b.co');
    expect(result.found).toEqual([]);
  });

  it('reads points that lost their bullets, as in a PDF printed from a browser', () => {
    const { answers } = extractFromCvText(
      [
        'Shivam Sharma',
        'Experience',
        'Frontend Engineer, Acme',
        'Jan 2021 - Present',
        'Bengaluru, Karnataka, India',
        'Cut load time by 60%',
        'Wrote the guide that everybody in the team still uses to',
        'this day',
        'Frontend Developer, Beta Labs',
        '2018 - 2020',
        'Built the design system for four teams',
      ].join('\n'),
    );
    expect(answers.experience.map(({ company, highlights }) => [company, highlights])).toEqual([
      ['Acme', ['Cut load time by 60%', 'Wrote the guide that everybody in the team still uses to this day']],
      ['Beta Labs', ['Built the design system for four teams']],
    ]);
  });

  it('takes a tool or a client for no website', () => {
    const { answers } = extractFromCvText(
      'Shivam Sharma\nSkills\nReact, Socket.io\nProjects\nA shop\n- Built it for client-shop.com last year',
    );
    expect(answers.links.website).toBe('');
    expect(extractFromCvText('Shivam Sharma\nshivam.dev | Kolkata').answers.links.website).toBe('shivam.dev');
  });

  it('finds the company or the role on the line over or under the dates', () => {
    const { answers } = extractFromCvText(
      [
        'Shivam Sharma',
        'Work experience',
        'Acme Commerce | Bengaluru',
        'Senior Engineer | Jan 2023 - Present',
        'Cut the load time of the shop by half',
        'Developer',
        'Beta Labs, Pune | 2020 - 2022',
        'Gamma Tech | 2018 - 2019',
        'Software Intern',
        'Wrote reports that ran by themselves every week',
      ].join('\n'),
    );
    expect(answers.experience.map(({ role, company }) => [role, company])).toEqual([
      ['Senior Engineer', 'Acme Commerce'],
      ['Developer', 'Beta Labs'],
      ['Software Intern', 'Gamma Tech'],
    ]);
    expect(answers.role).toBe('Senior Engineer');
  });

  it('takes the name and what follows it from beside a side column', () => {
    const text = 'Contact\nDelhi, India\nSkills\nReact\nSHIVAM SHARMA\nProduct Designer\nProfile\nI draw.';
    const { answers } = extract({ text, largestText: 'SHIVAM SHARMA' });
    expect(answers).toMatchObject({
      name: 'Shivam Sharma',
      role: 'Product Designer',
      location: 'Delhi, India',
    });
  });

  it('keeps a project with its tools, its year and its points apart', () => {
    const { answers } = extractFromCvText(
      'Shivam Sharma\nProjects\nFolio Kit | React, Vite 2024\nA kit for pages that load fast\nQueue Watch\nShows a queue, live',
    );
    expect(answers.projects).toMatchObject([
      { title: 'Folio Kit', stack: 'React, Vite', year: '2024', work: 'A kit for pages that load fast' },
      { title: 'Queue Watch', work: 'Shows a queue, live' },
    ]);
  });

  it('cuts a school and a degree on one line in two', () => {
    const { answers } = extractFromCvText(
      'Shivam Sharma\nEducation\n2016 - 2020 | B.Tech Computer Science, Delhi University\nCity School\n2014',
    );
    expect(answers.education).toMatchObject([
      { qualification: 'B.Tech Computer Science', school: 'Delhi University', period: '2016 - 2020' },
      { school: 'City School', period: '2014' },
    ]);
  });

  it('stays quick on a hostile file', () => {
    const started = performance.now();
    extractFromCvText(`${'a.'.repeat(50_000)}\n${'a@'.repeat(20_000)}`);
    expect(performance.now() - started).toBeLessThan(2000);
  });
});
