/**
 * Photographs every template with the example content, for the gallery.
 *
 *   node tooling/posters/take.mjs [template ...]
 *
 * Needs the app running in development (`pnpm dev`) and Microsoft Edge. Nothing else to install: it talks
 * to the browser over its own debugging port.
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = new URL('../../', import.meta.url);
const TARGET = new URL('apps/web/public/images/templates/', ROOT);
const DATA = new URL('apps/web/src/lib/template-posters.ts', ROOT);
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PAGE = 'http://localhost:3000/lab/poster/';
const PORT = 9333;
const SIZE = { width: 1200, height: 900 };
const WIDTHS = [640, 1200];
/** Long enough for the greeting of every template to have played, and for 3D scenes to load. */
const WAIT_MS = 7000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function readIds() {
  const options = readFileSync(new URL('packages/schema/src/theme-options.ts', ROOT), 'utf8');
  const [, block] = /TEMPLATE_IDS = \[([^\]]*)\]/.exec(options);
  return [...block.matchAll(/'(\w+)'/g)].map(([, id]) => id);
}

/** Opens a tab and returns a way to send it commands. */
async function openTab() {
  const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  const answers = new Map();
  let last = 0;
  socket.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    if (error) throw new Error(error.message);
    answers.get(id)?.(result);
  };
  return (method, params = {}) =>
    new Promise((resolve) => {
      last += 1;
      answers.set(last, resolve);
      socket.send(JSON.stringify({ id: last, method, params }));
    });
}

async function take(id) {
  const send = await openTab();
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { ...SIZE, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: PAGE + id });
  await send('Page.bringToFront');
  await wait(WAIT_MS);
  for (const width of WIDTHS) {
    const clip = { x: 0, y: 0, ...SIZE, scale: width / SIZE.width };
    const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 82, clip });
    writeFileSync(new URL(`${id}-${width}.webp`, TARGET), Buffer.from(data, 'base64'));
  }
  console.log(id);
}

const ids = readIds();
mkdirSync(TARGET, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'posters-'));
const browser = spawn(EDGE, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  '--no-first-run',
  '--hide-scrollbars',
  'about:blank',
]);
try {
  await wait(2500);
  // One at a time: only the tab in front draws its scenes at full speed.
  for (const id of process.argv.length > 2 ? process.argv.slice(2) : ids) await take(id);
} finally {
  browser.kill();
  await wait(800);
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}

const versions = ids.map((id) => {
  const picture = readFileSync(new URL(`${id}-1200.webp`, TARGET));
  return `  ${id}: '${createHash('sha256').update(picture).digest('hex').slice(0, 8)}',`;
});
writeFileSync(
  DATA,
  `/** Written by tooling/posters/take.mjs together with the pictures in public/images/templates. */
import type { TemplateId } from '@folix/schema';

/** Part of the address of a poster, so a new picture is never mistaken for the old one. */
export const POSTER_VERSIONS: Record<TemplateId, string> = {
${versions.join('\n')}
};
`,
);
