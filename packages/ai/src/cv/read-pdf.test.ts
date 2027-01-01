import { describe, expect, it } from 'vitest';

import { readPdf } from './read-pdf';

const PAGE_TEXT = 'BT /F 12 Tf 10 700 Td (Shivam builds things) Tj ET';

/** A page that shows a part ten times, which shows the next one ten times, and so on. */
function createPdf(levels: number): Uint8Array {
  const stream = (about: string, content: string) =>
    `<< ${about} /Length ${content.length} >>\nstream\n${content}\nendstream`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Contents 5 0 R /Resources << /Font << /F 4 0 R >> /XObject << /X 6 0 R >> >> >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    stream('', levels === 0 ? PAGE_TEXT : '/X Do'),
    ...Array.from({ length: levels }, (_, level) =>
      stream(
        `/Type /XObject /Subtype /Form /BBox [0 0 600 800] /Resources << /Font << /F 4 0 R >> /XObject << /X ${level + 7} 0 R >> >>`,
        level === levels - 1 ? PAGE_TEXT : '/X Do '.repeat(10),
      ),
    ),
  ];
  let file = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = file.length;
    file += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  const size = objects.length + 1;
  const table = `xref\n0 ${size}\n0000000000 65535 f \n${offsets.join('')}`;
  const end = `trailer << /Size ${size} /Root 1 0 R >>\nstartxref\n${file.length}\n%%EOF`;
  return Buffer.from(file + table + end);
}

describe('readPdf', () => {
  it('reads the text with its place on the page', async () => {
    const answer = await readPdf(createPdf(0), 8);
    if (answer.kind !== 'pages') throw new Error('Expected pages');
    expect(answer.pages[0]?.width).toBe(600);
    expect(answer.pages[0]?.pieces[0]).toMatchObject({ text: 'Shivam builds things', x: 10, y: 700 });
  });

  it('stops a file that would never end, and stays free for others meanwhile', async () => {
    let ticks = 0;
    const timer = setInterval(() => (ticks += 1), 50);
    await expect(readPdf(createPdf(12), 8, 1_500)).rejects.toThrow('too long');
    clearInterval(timer);
    expect(ticks).toBeGreaterThan(10);
  });

  it('counts pages, and refuses what is no PDF', async () => {
    expect(await readPdf(createPdf(0), 0)).toEqual({ kind: 'tooManyPages' });
    await expect(readPdf(Buffer.from('%PDF-1.4 nothing'), 8)).rejects.toThrow();
  });
});
