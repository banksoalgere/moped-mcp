// Configure both clients locally. Only the clients need the machine key.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = dirname(fileURLToPath(import.meta.url));
const [origin, destination] = process.argv.slice(2);

function fail(message) {
  writeFileSync(process.stderr.fd, message + '\n');
  process.exit(1);
}

if (process.argv.length !== 4 || !destination) {
  fail('Usage: node build.mjs API_ORIGIN NEW_DIRECTORY');
}
// Check the raw input before URL normalization can hide paths or credentials.
if (!/^(?:https:\/\/[a-zA-Z0-9.-]+|http:\/\/(?:localhost|127\.0\.0\.1))(?::[0-9]+)?\/?$/.test(origin)
    || !URL.canParse(origin) || new URL(origin).port === '0') {
  fail('Expected an HTTPS API address without a path, or HTTP on localhost or 127.0.0.1.');
}
const endpoint = new URL('/mcp', origin);
if (['moped.dev', 'www.moped.dev', 'app.moped.dev'].includes(endpoint.hostname.replace(/\.$/, ''))) {
  fail('Use the API address from your Moped dashboard. The website and signup service do not run machines.');
}

const url = endpoint.href;
const { $schema, extensions, ...metadata } = JSON.parse(readFileSync(join(source, 'moped/plugin.json')));
const { name, description } = metadata;
const { interface: listing } = extensions['com.openai'];
const path = `./plugins/${name}`;
const root = resolve(destination);
mkdirSync(dirname(root), { recursive: true });
try {
  mkdirSync(root, { mode: 0o700 });
} catch (error) {
  if (error.code === 'EEXIST') fail('Destination already exists. Choose a new marketplace directory.');
  throw error;
}
writeFileSync(join(root, '.gitignore'), '*\n');

function write(file, value) {
  const target = join(root, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify(value, null, 2) + '\n');
}

const market = 'moped-dev';
write('.claude-plugin/marketplace.json', {
  name: market,
  description: 'Connect Claude Code to your Moped Linux machine.',
  owner: { name: listing.displayName },
  plugins: [{ name, source: path, description }],
});
write(`${path}/.claude-plugin/plugin.json`, {
  ...metadata,
  privacyPolicyUrl: listing.privacyPolicyURL,
  mcpServers: {
    [name]: { type: 'http', url, headers: { Authorization: 'Bearer ${MOPED_API_KEY}' } },
  },
});

write('.agents/plugins/marketplace.json', {
  name: market,
  interface: { displayName: 'Moped' },
  plugins: [{
    name,
    source: { source: 'local', path },
    policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' },
    category: listing.category,
  }],
});
// Codex's compatibility format supports reading the bearer from the host
// environment. A portable static HTTP header would send a literal placeholder.
write(`${path}/.codex-plugin/plugin.json`, {
  ...metadata,
  interface: listing,
  skills: './skills/',
  mcpServers: './codex-mcp.json',
});
write(`${path}/codex-mcp.json`, {
  mcpServers: { [name]: { url, bearer_token_env_var: 'MOPED_API_KEY' } },
});

for (const file of ['skills/moped/SKILL.md', 'assets/icon.png', 'README.md']) {
  const target = join(root, path, file);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(join(source, 'moped', file), target);
}

console.log(`Built ${name}@${market} for ${url}\nLocal marketplace: ${root}`);
