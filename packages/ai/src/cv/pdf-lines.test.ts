import { describe, expect, it } from 'vitest';

import { findLargestText, type PdfPiece, readPageLines } from './pdf-lines';

const WIDTH = 600;

/** A piece of text about as wide as it would be on paper. */
function piece(text: string, x: number, y: number, height = 10): PdfPiece {
  return { text, x, y, height, width: text.length * height * 0.5 };
}

const column = (words: string[], x: number, top: number) =>
  words.map((text, index) => piece(text, x, top - index * 15));

describe('readPageLines', () => {
  it('keeps apart what stands apart on one line', () => {
    const lines = readPageLines([piece('Shivam Sharma', 20, 700), piece('Delhi, India', 400, 700)], WIDTH);
    expect(lines).toEqual(['Shivam Sharma | Delhi, India']);
  });

  it('joins the pieces of a word and of a sentence', () => {
    const pieces = [piece('Front', 20, 700), piece('end', 45, 700.4), piece('engineer', 64, 700)];
    expect(readPageLines(pieces, WIDTH)).toEqual(['Frontend engineer']);
  });

  it('closes letters that are set wide apart', () => {
    expect(readPageLines([piece('W O R K  H I S T O R Y', 20, 700)], WIDTH)).toEqual(['WORK HISTORY']);
  });

  it('reads one column to its end before the next, below a name that crosses both', () => {
    const side = ['Contact', 'Delhi, India', 'Skills', 'React', 'TypeScript', 'Figma'];
    const main = [
      'Experience',
      'Engineer at Acme',
      'Cut the load time',
      'Projects',
      'Folio Kit',
      'A page kit',
    ];
    const lines = readPageLines(
      [
        piece('Shivam Sharma, frontend engineer', 60, 760, 24),
        ...column(side, 20, 700),
        ...column(main, 260, 700),
      ],
      WIDTH,
    );
    expect(lines).toEqual(['Shivam Sharma, frontend engineer', ...side, ...main]);
  });

  it('puts dates that wrap in a narrow column back together', () => {
    const pieces = [
      piece('Jan 2023 -', 20, 700),
      piece('Senior engineer, Acme', 80, 700),
      piece('Present', 20, 686),
      piece('Cut the load time by half', 80, 686),
      piece('Jun 2020 - Dec', 20, 660),
      piece('Developer, Beta Labs', 92, 660),
      piece('2022', 20, 646),
      piece('Moved the shop to a new stack', 80, 646),
    ];
    expect(readPageLines(pieces, WIDTH)).toEqual([
      'Jan 2023 - Present | Senior engineer, Acme',
      'Cut the load time by half',
      'Jun 2020 - Dec 2022 | Developer, Beta Labs',
      'Moved the shop to a new stack',
    ]);
  });

  it('does not take dates down the right side for a column', () => {
    const jobs = Array.from({ length: 8 }, (_, at) => [
      piece(`Senior frontend engineer at company number ${at}`, 20, 700 - at * 30),
      piece('2020 - 2022', 520, 700 - at * 30),
      piece('Built and ran the part of the shop that takes the money', 20, 685 - at * 30),
    ]).flat();
    expect(readPageLines(jobs, WIDTH)[0]).toBe('Senior frontend engineer at company number 0 | 2020 - 2022');
  });
});

describe('findLargestText', () => {
  it('is the name, wherever it stands', () => {
    expect(findLargestText([piece('Contact', 20, 760), piece('Shivam Sharma', 260, 740, 24)])).toBe(
      'Shivam Sharma',
    );
  });

  it('is nothing on a page in one size', () => {
    expect(findLargestText(column(['One', 'Two', 'Three', 'Four'], 20, 700))).toBe('');
  });
});
