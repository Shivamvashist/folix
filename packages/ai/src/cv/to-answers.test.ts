import { buildContentFromAnswers, LIST_LIMITS, portfolioContentSchema, TEXT_LIMITS } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import type { CvReply } from './cv-reply';
import { htmlToText } from './html-text';
import { toAnswers } from './to-answers';

const EMPTY: CvReply = {
  name: '',
  role: '',
  location: '',
  headline: '',
  bio: '',
  email: '',
  links: [],
  skills: [],
  experience: [],
  projects: [],
  education: [],
};

describe('toAnswers', () => {
  it('sorts links into their places', () => {
    const urls = [
      ['Checkout', 'https://github.com/shivam/checkout'],
      ['GitHub', 'https://github.com/shivam'],
      ['', 'linkedin.com/in/shivam-s'],
      ['', 'https://www.behance.net/shivam'],
      ['Portfolio', 'https://shivam.dev/work'],
      ['Mail', 'mailto:shivam@example.com'],
    ] as const;
    const { links } = toAnswers({ ...EMPTY, links: urls.map(([label, url]) => ({ label, url })) }, '');
    expect(links).toEqual({
      github: 'https://github.com/shivam',
      linkedin: 'linkedin.com/in/shivam-s',
      website: 'https://shivam.dev/work',
      more: 'https://github.com/shivam/checkout\nhttps://www.behance.net/shivam',
    });
  });

  it('never lets a phone number through', () => {
    const answers = toAnswers(
      { ...EMPTY, location: 'Delhi, +91 98765 43210', bio: 'Call (011) 2345-6789 0. At work 2019 - 2022.' },
      '',
    );
    expect(answers.location).toBe('Delhi,');
    expect(answers.bio).toBe('Call . At work 2019 - 2022.');
  });

  it('puts a word between two dates that stood on lines of their own', () => {
    const periods = [
      'Mar 2023 Present',
      'Jan 2021 Feb 2023',
      '2017 2019',
      '2015 Sept. 2017',
      'Summer 2016',
      '2014',
    ];
    const education = periods.map((period) => ({ qualification: 'B.Sc', school: 'IIT', period }));
    expect(toAnswers({ ...EMPTY, education }, '').education.map((item) => item.period)).toEqual([
      'Mar 2023 to Present',
      'Jan 2021 to Feb 2023',
      '2017 to 2019',
      '2015 to Sept. 2017',
      'Summer 2016',
      '2014',
    ]);
  });

  it('writes a name in capitals as a name', () => {
    expect(toAnswers({ ...EMPTY, name: "SHIVAM O'NEIL-SHARMA" }, '').name).toBe("Shivam O'Neil-Sharma");
    expect(toAnswers({ ...EMPTY, name: 'Shivam McKay' }, '').name).toBe('Shivam McKay');
  });

  it('writes periods one way', () => {
    const periods = [
      'Jan 2020 – Mar 2021',
      '2019-2020',
      `2018 ${String.fromCharCode(0x2014)} Present`,
      '03/2019 - 04/2020',
    ];
    const education = periods.map((period) => ({ qualification: 'B.Sc', school: 'IIT', period }));
    expect(toAnswers({ ...EMPTY, education }, '').education.map((item) => item.period)).toEqual([
      'Jan 2020 to Mar 2021',
      '2019 to 2020',
      '2018 to Present',
      '03/2019 to 04/2020',
    ]);
  });

  it('makes valid content from far too much of everything, and cuts no sentence', () => {
    const long = Array.from({ length: 60 }, (_, at) => `This is sentence ${at}.`).join(' ');
    const many = <T>(item: T) => Array.from({ length: 40 }, () => item);
    const reply: CvReply = {
      ...EMPTY,
      name: long,
      headline: long,
      bio: long,
      skills: many({ group: 'A, long: name', items: many(long) }),
      experience: many({
        role: 'Engineer',
        company: long,
        period: long,
        tools: many('Go'),
        points: many(long),
      }),
      projects: many({ title: long, year: long, url: 'x'.repeat(900), tools: [], points: [long] }),
      education: many({ qualification: long, school: long, period: long }),
      links: many({ label: '', url: 'https://example.com' }),
    };
    const answers = toAnswers(reply, '');
    expect(portfolioContentSchema.safeParse(buildContentFromAnswers(answers)).success).toBe(true);
    expect(answers.bio.length).toBeLessThanOrEqual(TEXT_LIMITS.paragraph);
    expect(answers.bio.endsWith('.')).toBe(true);
    expect(answers.experience).toHaveLength(LIST_LIMITS.experience);
    expect(answers.experience[0]?.highlights.every((point) => point.endsWith('.'))).toBe(true);
  });
});

describe('htmlToText', () => {
  it('keeps bullets, cells and the addresses behind words', () => {
    const html =
      '<p>Shivam &amp; co</p><table><tr><td><p>Engineer</p></td><td><p>2020</p></td></tr></table>' +
      '<ul><li>Cut <strong>costs</strong></li></ul><p><a href="https://github.com/shivam">GitHub</a></p>';
    expect(htmlToText(html)).toEqual({
      text: 'Shivam & co\nEngineer | 2020\n• Cut costs\nGitHub',
      links: ['https://github.com/shivam'],
    });
  });
});
