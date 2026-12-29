import { inflateRawSync } from 'node:zlib';

/** Marks the end of a ZIP, and points to its list of files. */
const END_OF_DIRECTORY = 0x06054b50;
const DIRECTORY_ENTRY = 0x02014b50;
const DEFLATED = 8;

/**
 * Whether the text parts of a Word file stay under `maxBytes` once unpacked. A file of a few
 * hundred kilobytes can unpack to gigabytes, and the size it claims for itself can be a lie, so
 * each part is really unpacked, and stopped as soon as it goes over.
 */
export function isSafeToUnpack(bytes: Uint8Array, maxBytes: number): boolean {
  const file = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = file.length - 22;
  while (end >= 0 && file.readUInt32LE(end) !== END_OF_DIRECTORY) end -= 1;
  if (end < 0) return false;

  let left = maxBytes;
  let entry = file.readUInt32LE(end + 16);
  for (let count = file.readUInt16LE(end + 10); count > 0; count -= 1) {
    if (file.readUInt32LE(entry) !== DIRECTORY_ENTRY) return false;
    const method = file.readUInt16LE(entry + 10);
    const packedSize = file.readUInt32LE(entry + 20);
    const nameLength = file.readUInt16LE(entry + 28);
    const name = file.toString('utf8', entry + 46, entry + 46 + nameLength);
    if (/\.(xml|rels)$/i.test(name)) {
      const local = file.readUInt32LE(entry + 42);
      const start = local + 30 + file.readUInt16LE(local + 26) + file.readUInt16LE(local + 28);
      const packed = file.subarray(start, start + packedSize);
      try {
        left -= method === DEFLATED ? inflateRawSync(packed, { maxOutputLength: left }).length : packedSize;
      } catch {
        return false;
      }
      if (left <= 0) return false;
    }
    entry += 46 + nameLength + file.readUInt16LE(entry + 30) + file.readUInt16LE(entry + 32);
  }
  return true;
}
