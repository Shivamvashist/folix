import { parentPort, workerData } from 'node:worker_threads';

import { getDocumentProxy } from 'unpdf';

/**
 * Takes the text pieces and the addresses out of a PDF, on a thread of its own. A file can be made so
 * that reading it never ends, and only a thread can be stopped from outside (`read-pdf.ts`). Plain
 * JavaScript without imports of ours, because tests and the live server load this file differently.
 *
 * @returns {Promise<import('./read-pdf').PdfAnswer>}
 */
async function read() {
  const { bytes, maxPages } = workerData;
  const document = await getDocumentProxy(bytes);
  if (document.numPages > maxPages) return { kind: 'tooManyPages' };
  const pages = [];
  for (let number = 1; number <= document.numPages; number += 1) {
    const page = await document.getPage(number);
    const [content, annotations] = await Promise.all([page.getTextContent(), page.getAnnotations()]);
    const [left = 0, , right = 0] = page.view;
    pages.push({
      width: right - left,
      pieces: content.items.flatMap((item) => {
        if (!('str' in item)) return [];
        const [, , , , x = 0, y = 0] = item.transform;
        return [{ text: item.str, x, y, width: item.width, height: item.height }];
      }),
      links: annotations.flatMap(({ url }) => (typeof url === 'string' ? [url] : [])),
    });
  }
  return { kind: 'pages', pages };
}

// Anything that goes wrong ends the thread with an error, which the other side takes for "unreadable".
parentPort?.postMessage(await read());
