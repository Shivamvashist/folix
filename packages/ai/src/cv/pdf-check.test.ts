import { deflateSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { isSafePdf } from './pdf-check';

function createPdf(data: Buffer | string, description = '/Filter /FlateDecode'): Buffer {
  return Buffer.concat([
    Buffer.from(`%PDF-1.7\n1 0 obj\n<< ${description} >>\nstream\n`),
    Buffer.from(data),
    Buffer.from('\nendstream\nendobj\n%%EOF'),
  ]);
}

const LIMIT = 1_000_000;
const packedZeros = deflateSync(Buffer.alloc(5_000_000));

function toAscii85(data: Buffer): string {
  let text = '';
  for (let at = 0; at + 4 <= data.length; at += 4) {
    let value = data.readUInt32BE(at);
    let group = '';
    for (let digit = 0; digit < 5; digit += 1) {
      group = String.fromCharCode(33 + (value % 85)) + group;
      value = Math.floor(value / 85);
    }
    text += group;
  }
  return `${text}~>`;
}

describe('isSafePdf', () => {
  it('accepts an ordinary page, and parts that are not packed', async () => {
    expect(await isSafePdf(createPdf(deflateSync('BT (Shivam) Tj ET')), LIMIT)).toBe(true);
    expect(await isSafePdf(createPdf('BT (Shivam) Tj ET', ''), LIMIT)).toBe(true);
  });

  it('refuses a small file that unpacks to too much', async () => {
    expect(packedZeros.length).toBeLessThan(10_000);
    expect(await isSafePdf(createPdf(packedZeros), LIMIT)).toBe(false);
  });

  it('adds the parts up', async () => {
    const part = createPdf(deflateSync(Buffer.alloc(600_000)));
    expect(await isSafePdf(part, LIMIT)).toBe(true);
    expect(await isSafePdf(Buffer.concat([part, part]), LIMIT)).toBe(false);
  });

  it.each([
    ['says it is a picture', createPdf(packedZeros, '/Subtype /Image /Filter /FlateDecode')],
    ['hides its filter', createPdf(packedZeros, '/Filter 9 0 R')],
    ['is cut short', createPdf(packedZeros.subarray(0, -20))],
    ['has a wrong checksum', createPdf(Buffer.concat([packedZeros.subarray(0, -4), Buffer.alloc(4)]))],
    ['is packed twice', createPdf(deflateSync(packedZeros))],
    ['is written as letters', createPdf(toAscii85(packedZeros))],
    ['is written as hex', createPdf(`${packedZeros.toString('hex')}>`)],
  ])('refuses one that %s', async (_, file) => {
    expect(await isSafePdf(file, LIMIT)).toBe(false);
  });

  it('refuses what it cannot judge: a locked file, and old packing, also in disguise', async () => {
    expect(await isSafePdf(Buffer.from('%PDF-1.7 trailer << /Encrypt 5 0 R >>'), LIMIT)).toBe(false);
    expect(await isSafePdf(createPdf('x', '/Filter /L#5aWDecode'), LIMIT)).toBe(false);
  });
});
