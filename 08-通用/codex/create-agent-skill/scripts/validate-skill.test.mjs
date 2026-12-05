import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const validator = fileURLToPath(new URL('./validate-skill.mjs', import.meta.url));
const defaults = 'name: sample-skill\ndescription: "Checks project config. Use when validating config."';

function runFixture(t, { frontmatter = defaults, body = '# Config check\n\nValidate against the project schema.', openai, target = 'portable', raw, files = {}, directory = 'sample-skill' } = {}) {
  const tempParent = fs.realpathSync(os.tmpdir());
  const tempRoot = fs.mkdtempSync(path.join(tempParent, 'skill-validator-test-中文 paths-'));
  t.after(() => {
    const resolved = fs.realpathSync(tempRoot);
    assert.equal(path.dirname(resolved), tempParent);
    assert.ok(path.basename(resolved).startsWith('skill-validator-test-'));
    fs.rmSync(resolved, { recursive: true, force: true });
  });
  const skill = path.join(tempRoot, directory);
  fs.mkdirSync(skill);
  fs.writeFileSync(path.join(skill, 'SKILL.md'), raw ?? `---\n${frontmatter}\n---\n\n${body}\n`, 'utf8');
  for (const [relative, contents] of Object.entries(files)) {
    const destination = path.join(skill, relative);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, contents, 'utf8');
  }
  if (openai !== undefined) {
    fs.mkdirSync(path.join(skill, 'agents'));
    fs.writeFileSync(path.join(skill, 'agents', 'openai.yaml'), openai, 'utf8');
  }
  const result = spawnSync(process.execPath, [validator, skill, '--target', target], { encoding: 'utf8' });
  assert.equal(result.stderr, '', result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(result.status, report.ok ? 0 : 1);
  return report;
}

function hasError(report, code) {
  assert.equal(report.ok, false);
  assert.ok(report.errors.some((entry) => entry.code === code), JSON.stringify(report.errors));
}

test('ordinary portable skill passes', (t) => {
  const report = runFixture(t);
  assert.equal(report.ok, true);
  assert.deepEqual(report.warnings, []);
});

for (const [label, frontmatter] of [
  ['flow metadata', `${defaults}\nmetadata: {author: "example-org", version: "1.0"}`],
  ['quoted keys', '"name": sample-skill\n"description": "Use when validating config."'],
  ['block scalar modifiers', 'name: sample-skill\ndescription: >2-\n  Checks project config.\n  Use when validating config.'],
  ['escaped Windows path', 'name: sample-skill\ndescription: "Use when checking C:\\\\project configs."'],
]) {
  test(`valid YAML accepts ${label}`, (t) => assert.equal(runFixture(t, { frontmatter }).ok, true));
}

for (const [label, frontmatter] of [
  ['invalid escape', 'name: sample-skill\ndescription: "Use when checking C:\\project"'],
  ['unterminated nested string', `${defaults}\nmetadata:\n  author: "unterminated`],
  ['duplicate field', `${defaults}\nname: duplicate`],
  ['invalid flow map', `${defaults}\nmetadata: {author: "example"`],
  ['unquoted colon', 'name: sample-skill\ndescription: Use when checking: config'],
  ['unknown YAML tag', `${defaults}\nmetadata: !custom {author: "example"}`],
]) {
  test(`invalid YAML rejects ${label}`, (t) => hasError(runFixture(t, { frontmatter }), 'yaml-syntax'));
}

for (const value of ['true', '123', 'null', 'yes', '2026-12-01', '[]']) {
  test(`description must be a string: ${value}`, (t) => {
    hasError(runFixture(t, { frontmatter: `name: sample-skill\ndescription: ${value}`, target: 'codex' }), 'description-type');
  });
}

test('whitespace-only description is empty', (t) => {
  hasError(runFixture(t, { frontmatter: 'name: sample-skill\ndescription: "   "' }), 'description-empty');
});

test('portable metadata entries retain their actual types', (t) => {
  hasError(runFixture(t, { frontmatter: `${defaults}\nmetadata:\n  version: 1\n  enabled: true` }), 'metadata-entry-type');
});

test('portable allowed-tools rejects a sequence', (t) => {
  hasError(runFixture(t, { frontmatter: `${defaults}\nallowed-tools: [Read, Write]` }), 'allowed-tools-format');
});

test('Claude Code accepts tool lists, aliases, and angle brackets', (t) => {
  const report = runFixture(t, {
    frontmatter: 'name: config-alias\ndescription: "Use when checking <config>."\nallowed-tools: [Read, Write]',
    target: 'claude-code',
  });
  assert.equal(report.ok, true);
  assert.ok(report.warnings.some((entry) => entry.code === 'name-dir-mismatch'));
  assert.ok(report.warnings.some((entry) => entry.code === 'description-angle-brackets'));
});

test('Claude Code rejects its synced directory regardless of capitalization', (t) => {
  hasError(runFixture(t, { directory: 'Synced', target: 'claude-code' }), 'name-reserved-dir');
});

test('Claude Code rejects the synced namespace in a frontmatter alias', (t) => {
  hasError(runFixture(t, {
    frontmatter: 'name: anthropic-skills:pdf\ndescription: "Use when processing PDFs."',
    target: 'claude-code',
  }), 'name-reserved-namespace');
});

test('Codex rejects Claude Code extension fields', (t) => {
  hasError(runFixture(t, { frontmatter: `${defaults}\ncontext: fork`, target: 'codex' }), 'non-portable-field');
});

test('invalid openai.yaml fails validation', (t) => {
  hasError(runFixture(t, { openai: 'interface:\n  display_name: "unterminated\n' }), 'openai-yaml-syntax');
});

test('openai.yaml checks interface value types without crashing', (t) => {
  hasError(runFixture(t, { openai: 'interface:\n  default_prompt: true\n' }), 'openai-interface-value-type');
});

test('openai.yaml preserves explicit invocation policy type', (t) => {
  hasError(runFixture(t, { openai: 'policy:\n  allow_implicit_invocation: "false"\n' }), 'openai-policy-value-type');
});

test('full openai.yaml with nested dependencies is accepted', (t) => {
  const report = runFixture(t, {
    openai: `interface:
  display_name: "Config checker"
  short_description: "Checks project configuration inputs"
  default_prompt: "Use $sample-skill to validate this config."
policy:
  allow_implicit_invocation: false
dependencies:
  tools:
    - type: "mcp"
      value: "example"
      description: "Example server"
      transport: "streamable_http"
      url: "https://example.com/mcp"
`,
  });
  assert.equal(report.ok, true);
  assert.deepEqual(report.warnings, []);
});

test('missing Markdown file links fail validation', (t) => {
  hasError(runFixture(t, { body: 'Read [the schema](references/missing.md).' }), 'missing-file');
});

test('angle-bracket Markdown destinations support spaces and parentheses', (t) => {
  const report = runFixture(t, {
    body: 'Read [the schema](<references/project (local) config.md#schema> "Config schema").',
    files: { 'references/project (local) config.md': '# Schema\n' },
  });
  assert.equal(report.ok, true, JSON.stringify(report.errors));
  assert.deepEqual(report.warnings, []);
});

test('missing angle-bracket Markdown destinations report the full path', (t) => {
  const report = runFixture(t, { body: 'Read [the schema](<references/missing config.md>).' });
  hasError(report, 'missing-file');
  assert.match(report.errors.find((entry) => entry.code === 'missing-file').message, /references\/missing config\.md/);
});

test('unfinished scaffold placeholders fail validation', (t) => {
  hasError(runFixture(t, { body: '[TODO: describe the workflow]' }), 'placeholder');
});

test('unclosed code fences fail validation', (t) => {
  hasError(runFixture(t, { body: '```sh\ncheck-config' }), 'unclosed-fence');
});

test('BOM is rejected before target client parsing', (t) => {
  hasError(runFixture(t, { raw: `\uFEFF---\n${defaults}\n---\nCheck the config.\n` }), 'bom');
});

test('CLI reports usage errors with exit 2', () => {
  const result = spawnSync(process.execPath, [validator, '--target', 'unknown'], { encoding: 'utf8' });
  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /Error:/);
});

test('--help lists setup and exit codes', () => {
  const result = spawnSync(process.execPath, [validator, '--help'], { encoding: 'utf8' });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /npm ci --prefix scripts/);
  assert.match(result.stdout, /Exit codes:/);
});
