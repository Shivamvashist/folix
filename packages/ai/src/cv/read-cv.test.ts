import { MockLanguageModelV4 } from 'ai/test';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CvReply } from './cv-reply';
import type { ModelCall } from './extract-with-model';
import { readCv } from './read-cv';

/** The smallest PDF that holds these lines. */
function makePdf(lines: string[]): Uint8Array {
  const text = lines.map((line, at) => `BT /F1 12 Tf 40 ${760 - at * 20} Td (${line}) Tj ET`).join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  const body = objects.map((object, at) => `${at + 1} 0 obj\n${object}\nendobj`).join('\n');
  return new TextEncoder().encode(`%PDF-1.4\n${body}\ntrailer << /Root 1 0 R /Size 6 >>\n%%EOF`);
}

const CV = makePdf([
  'Shivam Sharma',
  'Frontend Engineer',
  'shivam@example.com, github.com/shivam, +91 98765 43210',
  'Experience',
  'Frontend Engineer at Acme, Jan 2021 - Present',
  '- Cut the load time by 60% for every visitor of the shop',
]);

const REPLY: CvReply = {
  name: 'Shivam Sharma',
  role: 'Frontend Engineer',
  location: '',
  headline: '',
  bio: '',
  email: 'shivam@example.com',
  links: [{ label: 'GitHub', url: 'https://github.com/shivam' }],
  skills: [],
  experience: [
    {
      role: 'Frontend Engineer',
      company: 'Acme',
      period: 'Jan 2021 - Present',
      tools: [],
      points: ['Cut the load time by 60% for every visitor of the shop'],
    },
  ],
  projects: [],
  education: [],
};

function modelThatSays(...answers: (string | Error)[]) {
  const calls: ModelCall[] = [];
  let at = 0;
  const model = new MockLanguageModelV4({
    doGenerate: () => {
      const answer = answers[Math.min(at, answers.length - 1)] ?? '';
      at += 1;
      if (answer instanceof Error) return Promise.reject(answer);
      return Promise.resolve({
        content: [{ type: 'text', text: answer }],
        finishReason: { unified: 'stop', raw: undefined },
        usage: {
          inputTokens: { total: 900, noCache: 900, cacheRead: undefined, cacheWrite: undefined },
          outputTokens: { total: 300, text: 300, reasoning: undefined },
        },
        warnings: [],
      });
    },
  });
  return {
    model,
    calls,
    options: { model, id: 'test-model', onCall: (call: ModelCall) => calls.push(call) },
  };
}

const read = (model: ReturnType<typeof modelThatSays>['options'] | null, bytes = CV) =>
  readCv(bytes.slice(), { accountEmail: 'account@example.com', model });

afterEach(() => vi.restoreAllMocks());

describe('readCv', () => {
  it('gives the model the file, and takes over what it copied', async () => {
    const { model, calls, options } = modelThatSays(JSON.stringify(REPLY));
    const result = await read(options);
    expect(result).toMatchObject({
      ok: true,
      extraction: {
        answers: {
          name: 'Shivam Sharma',
          links: { github: 'https://github.com/shivam' },
          experience: [{ company: 'Acme', period: 'Jan 2021 to Present' }],
        },
        found: ['name', 'role', 'email', 'links', 'experience'],
      },
    });
    expect(JSON.stringify(model.doGenerateCalls[0]?.prompt)).toContain('application/pdf');
    expect(calls).toMatchObject([
      { model: 'test-model', outcome: 'ok', inputTokens: 900, outputTokens: 300 },
    ]);
  });

  it('takes out what is not in the CV: a company, a number, a link', async () => {
    const { options } = modelThatSays(
      JSON.stringify({
        ...REPLY,
        location: 'San Francisco',
        links: [{ label: 'Website', url: 'https://evil.example.org' }],
        experience: [
          { ...REPLY.experience[0], points: ['Cut the load time by 95% for every visitor of the shop'] },
          { role: 'Chief Wizard', company: 'Globex', period: '1999 - 2004', tools: ['COBOL'], points: [] },
        ],
      }),
    );
    const result = await read(options);
    expect(result.ok && result.extraction.answers).toMatchObject({
      location: '',
      links: { website: '' },
      experience: [{ company: 'Acme', highlights: [] }],
    });
    expect(result.ok && result.extraction.answers.experience).toHaveLength(1);
  });

  it('asks once more when the answer has the wrong shape', async () => {
    const { calls, options } = modelThatSays('{"name": 4}', JSON.stringify(REPLY));
    expect(await read(options)).toMatchObject({
      ok: true,
      extraction: { answers: { name: 'Shivam Sharma' } },
    });
    expect(calls.map((call) => call.outcome)).toEqual(['invalid', 'ok']);
  });

  it('falls back on the rules when the model cannot be reached, and logs nothing from the CV', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { calls, options } = modelThatSays(new Error('Refused: Shivam Sharma'));
    expect(await read(options)).toMatchObject({
      ok: true,
      extraction: { answers: { name: 'Shivam Sharma', experience: [{ company: 'Acme' }] } },
    });
    expect(calls.map((call) => call.outcome)).toEqual(['failed']);
    expect(JSON.stringify(log.mock.calls)).not.toContain('Shivam');
  });

  it('reads a scan with a model only', async () => {
    const scan = makePdf([]);
    expect(await read(null, scan)).toEqual({ ok: false, reason: 'noText' });
    const { options } = modelThatSays(JSON.stringify(REPLY));
    expect(await read(options, scan)).toMatchObject({
      ok: true,
      extraction: { answers: { role: 'Frontend Engineer' } },
    });
  });

  it('refuses a file that is neither PDF nor Word before any model sees it', async () => {
    const { model, options } = modelThatSays(JSON.stringify(REPLY));
    expect(await read(options, new TextEncoder().encode('hello'))).toEqual({
      ok: false,
      reason: 'unsupported',
    });
    expect(model.doGenerateCalls).toHaveLength(0);
  });
});
