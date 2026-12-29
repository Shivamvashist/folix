import { deflateRawSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { isSafeToUnpack } from './inflate-check';

/** A ZIP with one file in it, as small as the format allows. `claimed` is the size it says it has. */
function createZip(name: string, text: string, claimed = text.length): Uint8Array {
  const packed = deflateRawSync(Buffer.from(text));
  const title = Buffer.from(name);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(packed.length, 18);
  local.writeUInt32LE(claimed, 22);
  local.writeUInt16LE(title.length, 26);
  const entry = Buffer.alloc(46);
  entry.writeUInt32LE(0x02014b50, 0);
  entry.writeUInt16LE(8, 10);
  entry.writeUInt32LE(packed.length, 20);
  entry.writeUInt32LE(claimed, 24);
  entry.writeUInt16LE(title.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(entry.length + title.length, 12);
  end.writeUInt32LE(local.length + title.length + packed.length, 16);
  return Buffer.concat([local, title, packed, entry, title, end]);
}

describe('isSafeToUnpack', () => {
  it('accepts an ordinary document', () => {
    expect(isSafeToUnpack(createZip('word/document.xml', '<p>Shivam</p>'), 1000)).toBe(true);
  });

  it('refuses one that unpacks to more than it may, whatever it claims', () => {
    const text = 'a'.repeat(100_000);
    expect(isSafeToUnpack(createZip('word/document.xml', text), 1000)).toBe(false);
    expect(isSafeToUnpack(createZip('word/document.xml', text, 10), 1000)).toBe(false);
  });

  it('refuses what is not a ZIP', () => {
    expect(isSafeToUnpack(new TextEncoder().encode('just some words, long enough to look at'), 1000)).toBe(
      false,
    );
    expect(isSafeToUnpack(new Uint8Array(), 1000)).toBe(false);
  });
});
