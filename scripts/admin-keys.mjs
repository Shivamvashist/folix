// Makes a pair of keys for the admin panel.
//
//   pnpm admin:keys panel full
//   pnpm admin:keys charts read
//
// The public half goes into ADMIN_API_KEYS of this app, and is no secret. The private half goes into the
// settings of the panel's server and nowhere else: whoever has it can do what the key may do. It is shown
// once and kept nowhere. How to use, change and withdraw keys: docs/engineering/admin-api.md.
import console from 'node:console';
import { generateKeyPairSync } from 'node:crypto';
import process from 'node:process';

const [id = '', scope = ''] = process.argv.slice(2);
if (!/^[a-z0-9-]{2,32}$/.test(id) || id === 'app' || !['read', 'full'].includes(scope)) {
  console.error('Usage: pnpm admin:keys <name> <read|full>');
  console.error('The name is 2 to 32 small letters, digits or dashes, such as panel-2027.');
  process.exit(1);
}

const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const { x } = publicKey.export({ format: 'jwk' });
const secret = privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64url');

console.warn(`
For this app, in ADMIN_API_KEYS (with a comma between keys, when there is one already):

${id}:${scope}:${x}

For the server of the admin panel only. Never in a browser, a chat or a repository:

FOLIX_ADMIN_KEY_ID=${id}
FOLIX_ADMIN_PRIVATE_KEY=${secret}
`);
