/** Which files a CV can be. The server checks all of it again. */

export const CV_ACCEPT =
  '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const CV_MAX_MB = 4;

/** Quick checks in the browser, so an obviously wrong file never uploads. */
export function getCvFileProblem(file: Pick<File, 'name' | 'size'>): string | null {
  if (!/\.(pdf|docx)$/i.test(file.name)) return 'Upload a PDF or a Word (.docx) file.';
  if (file.size === 0) return 'That file is empty.';
  if (file.size > CV_MAX_MB * 1024 * 1024) return `That file is over ${CV_MAX_MB} MB. Try a smaller export.`;
  return null;
}

/**
 * A CV picked on one page and read on the next. A file cannot travel in an address, so it waits here,
 * in memory only, until the page that reads it asks for it.
 */
let waiting: File | null = null;

export function handOverCv(file: File) {
  waiting = file;
}

export function isCvWaiting(): boolean {
  return waiting !== null;
}

/** Takes the waiting file, once. */
export function takeCv(): File | null {
  const file = waiting;
  waiting = null;
  return file;
}
