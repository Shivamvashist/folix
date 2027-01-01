import { createInflateRaw } from 'node:zlib';

const STREAM = Buffer.from('stream');
/** More parts than any CV of a few pages has. */
const MAX_STREAMS = 5_000;
/** How often something packed may hold something packed again. */
const MAX_DEPTH = 3;
const CHUNK_BYTES = 64 * 1024;

const isSpace = (byte: number | undefined): boolean => byte !== undefined && byte <= 0x20;

/** The two bytes that open every packed part. The reader gives up without them, so we may too. */
function isPacked(data: Buffer): boolean {
  const [first = 0, second = 0] = data;
  return (first & 0x0f) === 8 && ((first << 8) | second) % 31 === 0 && data.length > 2;
}

/** Packed bytes written as letters, which some tools do so a file survives old mail servers. */
function fromAscii85(text: string): Buffer {
  const bytes: number[] = [];
  let group: number[] = [];
  for (const letter of text.replace(/^\s*<~/, '').replace(/\s/g, '')) {
    if (letter === 'z' && group.length === 0) {
      bytes.push(0, 0, 0, 0);
      continue;
    }
    const digit = letter.charCodeAt(0) - 33;
    if (digit < 0 || digit > 84) break;
    group.push(digit);
    if (group.length < 5) continue;
    const value = group.reduce((sum, each) => sum * 85 + each, 0);
    bytes.push((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
    group = [];
  }
  return Buffer.from(bytes);
}

const fromHex = (text: string): Buffer => Buffer.from(text.replace(/\s/g, ''), 'hex');

/** The packed bytes behind text, or null. A few letters are tried before the whole part is read. */
function readAsText(data: Buffer): Buffer | null {
  for (const [decode, end] of [
    [fromAscii85, '~>'],
    [fromHex, '>'],
  ] as const) {
    if (!isPacked(decode(data.toString('latin1', 0, 40)))) continue;
    const stop = data.indexOf(end);
    return decode(data.toString('latin1', 0, stop === -1 ? data.length : stop));
  }
  return null;
}

type Unpacked = { size: number; /** Kept only when it is itself packed. */ output: Buffer | null };

/**
 * Unpacks without trusting where the part is said to end or whether its checksum is right, because the
 * reader does not either. What came out before an error counts. Stops once over `maxBytes`.
 */
function unpack(data: Buffer, maxBytes: number): Promise<Unpacked> {
  return new Promise((resolve) => {
    const inflate = createInflateRaw({ chunkSize: CHUNK_BYTES });
    const kept: Buffer[] = [];
    let size = 0;
    let isNested = false;
    const finish = (extra = 0) => {
      inflate.destroy();
      resolve({ size: size + extra, output: isNested ? Buffer.concat(kept) : null });
    };
    inflate.on('data', (chunk: Buffer) => {
      if (size === 0) isNested = isPacked(chunk) || readAsText(chunk.subarray(0, 200)) !== null;
      size += chunk.length;
      if (isNested) kept.push(chunk);
      if (size > maxBytes) finish();
    });
    inflate.on('end', () => finish());
    // What was unpacked since the last chunk is lost with the error, so it counts as a full one.
    inflate.on('error', () => finish(CHUNK_BYTES));
    inflate.end(data);
  });
}

async function measure(data: Buffer, maxBytes: number, depth = 0): Promise<number> {
  if (!isPacked(data)) {
    const bytes = readAsText(data);
    return bytes ? bytes.length + (await measure(bytes, maxBytes - bytes.length, depth)) : 0;
  }
  if (depth === MAX_DEPTH) return Infinity;
  const { size, output } = await unpack(data.subarray(2), maxBytes);
  if (size > maxBytes || !output) return size;
  return size + (await measure(output, maxBytes - size, depth + 1));
}

/**
 * Whether the parts of a PDF stay under `maxBytes` once unpacked. A small file can hold text that unpacks
 * to gigabytes, and the reader would try. Every part is judged by its bytes, not by what the file says
 * about it. Two kinds cannot be judged and are refused: a locked file, and a packing method from the
 * nineties that nothing writes a CV with.
 */
export async function isSafePdf(bytes: Uint8Array, maxBytes: number): Promise<boolean> {
  const file = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // A name may be written with codes in it: "/L#5AWDecode".
  const text = file
    .toString('latin1')
    .replace(/#([0-9a-f]{2})/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)));
  if (/\/Encrypt\s*(?:\d+\s+\d+\s+R|<<)/.test(text) || /\/LZW(?:Decode)?\b/.test(text)) return false;

  let left = maxBytes;
  let count = 0;
  for (let at = file.indexOf(STREAM); at !== -1; at = file.indexOf(STREAM, at)) {
    const isEnd = file.toString('latin1', Math.max(0, at - 3), at) === 'end';
    at += STREAM.length;
    if (isEnd) continue;
    count += 1;
    if (count > MAX_STREAMS) return false;
    let start = at;
    while (isSpace(file[start]) && start < at + 4) start += 1;
    left -= await measure(file.subarray(start), left);
    if (left < 0) return false;
  }
  return true;
}
