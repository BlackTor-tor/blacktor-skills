import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const skillRoot = path.resolve(import.meta.dirname, '..');
const skillFile = path.join(skillRoot, 'SKILL.md');
const docsDir = path.join(skillRoot, 'references', 'docs');
const manifestPath = path.join(skillRoot, 'references', 'crawl-manifest.json');
const pageIndexPath = path.join(skillRoot, 'references', 'page-index.md');
const searchIndexPath = path.join(skillRoot, 'references', 'search-index.json');
const openaiYamlPath = path.join(skillRoot, 'agents', 'openai.yaml');

const failures = [];

function fail(message) {
  failures.push(message);
}

function read(file) {
  return fs.readFileSync(file, 'utf8');
}

function exists(file, label = file) {
  if (!fs.existsSync(file)) {
    fail(`Missing ${label}`);
    return false;
  }
  return true;
}

exists(skillFile, 'SKILL.md');
exists(manifestPath, 'crawl-manifest.json');
exists(pageIndexPath, 'page-index.md');
exists(searchIndexPath, 'search-index.json');
exists(openaiYamlPath, 'agents/openai.yaml');

if (fs.existsSync(skillFile)) {
  const skill = read(skillFile);
  const match = skill.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    fail('SKILL.md missing YAML frontmatter');
  } else {
    const bytes = Buffer.byteLength(match[1], 'utf8');
    if (bytes > 1024) {
      fail(`SKILL.md frontmatter is too large: ${bytes} bytes`);
    }
    if (!/^name:\s*sard-uniapp$/m.test(match[1])) {
      fail('SKILL.md frontmatter name must be sard-uniapp');
    }
    if (!/^description:\s*.+/m.test(match[1])) {
      fail('SKILL.md frontmatter description missing');
    }
    if (match[1].includes('TODO')) {
      fail('SKILL.md frontmatter still contains TODO');
    }
  }
  if (skill.includes('TODO')) {
    fail('SKILL.md body still contains TODO');
  }
}

let manifest = [];
if (fs.existsSync(manifestPath)) {
  manifest = JSON.parse(read(manifestPath));
  if (manifest.length !== 138) {
    fail(`Expected 138 manifest pages, got ${manifest.length}`);
  }
}

const mdFiles = fs.existsSync(docsDir)
  ? fs.readdirSync(docsDir).filter((file) => file.endsWith('.md'))
  : [];
if (mdFiles.length !== 138) {
  fail(`Expected 138 reference docs, got ${mdFiles.length}`);
}

const missingDocs = [];
const badFences = [];
for (const page of manifest) {
  const filePath = path.join(docsDir, page.file);
  if (!fs.existsSync(filePath)) {
    missingDocs.push(page.file);
    continue;
  }
  const text = read(filePath);
  const fenceCount = (text.match(/```/g) || []).length;
  if (fenceCount % 2 !== 0) {
    badFences.push(page.file);
  }
  if (Buffer.byteLength(text, 'utf8') < 500) {
    fail(`Suspiciously small doc: ${page.file}`);
  }
}
if (missingDocs.length) {
  fail(`Missing docs from manifest: ${missingDocs.slice(0, 10).join(', ')}`);
}
if (badFences.length) {
  fail(`Unbalanced code fences: ${badFences.slice(0, 10).join(', ')}`);
}

if (fs.existsSync(searchIndexPath)) {
  const searchIndex = JSON.parse(read(searchIndexPath));
  if (searchIndex.length !== 138) {
    fail(`Expected 138 search entries, got ${searchIndex.length}`);
  }
}

if (fs.existsSync(openaiYamlPath)) {
  const openaiYaml = read(openaiYamlPath);
  if (!openaiYaml.includes('$sard-uniapp')) {
    fail('agents/openai.yaml default_prompt must mention $sard-uniapp');
  }
}

const smokeQueries = [
  ['button', '--limit', '1'],
  ['model-value', '--section', 'components', '--limit', '1'],
  ['request', 'retry', '--section', 'utilities', '--limit', '1'],
  ['dark', 'mode', '--limit', '1'],
];
for (const query of smokeQueries) {
  const result = spawnSync(process.execPath, [path.join('scripts', 'find-docs.mjs'), ...query], {
    cwd: skillRoot,
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    fail(`find-docs smoke query failed: ${query.join(' ')}\n${result.stdout}${result.stderr}`);
  }
}

if (failures.length) {
  console.error(JSON.stringify({ ok: false, failures }, null, 2));
  process.exit(1);
}

console.log(JSON.stringify({
  ok: true,
  docs: mdFiles.length,
  manifest: manifest.length,
  smokeQueries: smokeQueries.length,
}, null, 2));
