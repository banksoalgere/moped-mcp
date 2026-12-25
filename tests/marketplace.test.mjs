import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const builder = fileURLToPath(new URL('../build.mjs', import.meta.url));
const key = 'synthetic-private-bearer';
function build(t, origin) {
  const temp = mkdtempSync(join(tmpdir(), 'moped-market-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const root = join(temp, 'market');
  const result = spawnSync(process.execPath, [builder, origin, root], {
    env: { ...process.env, MOPED_API_KEY: key },
    encoding: 'utf8',
  });
  return { root, ...result };
}

test('both marketplaces install one plugin and read the private key at runtime', t => {
  const { root, status, stderr, stdout } = build(t, 'https://vm.example.org:8443/');
  assert.equal(status, 0, stderr);
  assert.ok(!(stdout + stderr).includes(key));
  const json = file => JSON.parse(readFileSync(join(root, file)));
  const claude = json('.claude-plugin/marketplace.json');
  const codex = json('.agents/plugins/marketplace.json');
  assert.equal(claude.name, 'moped-dev');
  assert.equal(claude.name, codex.name);
  assert.equal(claude.plugins.length, 1);
  assert.equal(codex.plugins.length, 1);
  const path = claude.plugins[0].source;
  assert.equal(path, codex.plugins[0].source.path);
  // Root metadata would override the native Codex manifest.
  assert.ok(!existsSync(join(root, path, 'plugin.json')));
  const a = json(join(path, '.claude-plugin/plugin.json'));
  const b = json(join(path, '.codex-plugin/plugin.json'));
  assert.equal(a.name, 'moped');
  assert.equal(a.name, b.name);
  assert.equal(a.version, b.version);
  const url = 'https://vm.example.org:8443/mcp';
  assert.deepEqual(a.mcpServers.moped, {
    type: 'http', url, headers: { Authorization: 'Bearer ${MOPED_API_KEY}' },
  });
  assert.deepEqual(json(join(path, b.mcpServers)).mcpServers.moped, {
    url, bearer_token_env_var: 'MOPED_API_KEY',
  });
  const skill = readFileSync(join(root, path, b.skills, 'moped/SKILL.md'), 'utf8');
  assert.match(skill, /^---\nname: moped\n/);
  assert.ok(existsSync(join(root, path, b.interface.logo)));
  assert.equal(a.privacyPolicyUrl, b.interface.privacyPolicyURL);
  assert.equal(readFileSync(join(root, '.gitignore'), 'utf8').trim(), '*');
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) assert.ok(!readFileSync(join(entry.parentPath, entry.name)).includes(key));
  }
});

test('allow local development and refuse to overwrite an existing marketplace', t => {
  const { root, status, stderr } = build(t, 'http://127.0.0.1:8791');
  assert.equal(status, 0, stderr);
  const second = spawnSync(process.execPath, [builder, 'https://other.example', root]);
  assert.notEqual(second.status, 0);
  assert.match(readFileSync(join(root, 'plugins/moped/codex-mcp.json'), 'utf8'), /127\.0\.0\.1:8791\/mcp/);
});

test('reject insecure hosts, ambiguous URLs and credentials without echoing them', t => {
  for (const origin of [
    'http://vm.example', 'http://localhost.example', 'https://vm.example/mcp',
    'https://vm.example:65536', 'https://vm.example#fragment',
    'https://' + key + '@vm.example', 'https://vm.example?key=' + key,
  ]) {
    const { root, status, stderr, stdout } = build(t, origin);
    assert.notEqual(status, 0);
    assert.match(stderr, /Expected an HTTPS API address/);
    assert.ok(!(stdout + stderr).includes(key));
    assert.ok(!existsSync(root));
  }
});

test('reject the public website and signup service as machine endpoints', t => {
  for (const origin of ['https://moped.dev/', 'https://www.moped.dev', 'https://APP.MOPED.DEV.:443']) {
    const { root, status, stderr } = build(t, origin);
    assert.notEqual(status, 0);
    assert.match(stderr, /API address from your Moped dashboard/);
    assert.ok(!existsSync(root));
  }
});
