import { afterEach, describe, expect, it } from 'vitest';

import { getCvFileProblem, handOverCv, isCvWaiting, takeCv } from '@/lib/cv-file';

describe('getCvFileProblem', () => {
  it.each(['cv.pdf', 'CV.PDF', 'my.cv.final.docx'])('takes %s', (name) => {
    expect(getCvFileProblem({ name, size: 1000 })).toBeNull();
  });

  it.each(['cv.doc', 'cv.png', 'pdf', 'cv.pdf.exe'])('refuses %s', (name) => {
    expect(getCvFileProblem({ name, size: 1000 })).toMatch(/PDF or a Word/);
  });

  it('refuses an empty file and one that is too large', () => {
    expect(getCvFileProblem({ name: 'cv.pdf', size: 0 })).toMatch(/empty/);
    expect(getCvFileProblem({ name: 'cv.pdf', size: 4 * 1024 * 1024 })).toBeNull();
    expect(getCvFileProblem({ name: 'cv.pdf', size: 4 * 1024 * 1024 + 1 })).toMatch(/4 MB/);
  });
});

describe('handing a CV to the next page', () => {
  afterEach(() => void takeCv());

  it('gives it out once', () => {
    const file = new File(['x'], 'cv.pdf');
    expect(takeCv()).toBeNull();
    handOverCv(file);
    expect(isCvWaiting()).toBe(true);
    expect(takeCv()).toBe(file);
    expect(isCvWaiting()).toBe(false);
    expect(takeCv()).toBeNull();
  });
});
