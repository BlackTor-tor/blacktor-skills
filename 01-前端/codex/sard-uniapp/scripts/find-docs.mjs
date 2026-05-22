import fs from 'node:fs';
import path from 'node:path';

const skillRoot = path.resolve(import.meta.dirname, '..');
const searchIndexPath = path.join(skillRoot, 'references', 'search-index.json');
const docsDir = path.join(skillRoot, 'references');

function usage() {
  console.log(`Usage:
  node scripts/find-docs.mjs <query> [--section guide|components|utilities] [--limit 10] [--show]

Examples:
  node scripts/find-docs.mjs button
  node scripts/find-docs.mjs model-value --section components --show
  node scripts/find-docs.mjs request retry --section utilities`);
}

function parseArgs(argv) {
  const args = { query: [], section: '', limit: 10, show: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--section') {
      args.section = argv[++i] || '';
    } else if (arg === '--limit') {
      args.limit = Number(argv[++i] || 10);
    } else if (arg === '--show') {
      args.show = true;
    } else if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else {
      args.query.push(arg);
    }
  }
  return args;
}

function score(entry, terms) {
  const haystacks = [
    [entry.title, 20],
    [entry.text, 18],
    [entry.link, 14],
    [entry.group, 8],
    [entry.apiSections.join(' '), 12],
    [entry.keywords.join(' '), 4],
    [entry.headings.map((heading) => heading.text).join(' '), 3],
  ];

  let total = 0;
  for (const term of terms) {
    for (const [value, weight] of haystacks) {
      const hay = String(value || '').toLowerCase();
      if (hay === term) {
        total += weight * 3;
      } else if (hay.includes(term)) {
        total += weight;
      }
    }
  }
  return total;
}

function variants(term) {
  const set = new Set([term]);
  if (term.includes('-')) {
    set.add(term.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase()).toLowerCase());
    set.add(term.replace(/-/g, ''));
  }
  if (/[A-Z]/.test(term)) {
    set.add(term.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`).replace(/^-/, '').toLowerCase());
  }
  if (term.includes(':')) {
    set.add(term.replace(':', '-'));
  }
  return [...set].map((item) => item.toLowerCase());
}

function bodyScore(entry, terms) {
  const fullPath = path.join(docsDir, entry.file);
  const body = fs.readFileSync(fullPath, 'utf8').toLowerCase();
  let total = 0;
  for (const term of terms.flatMap(variants)) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const count = (body.match(new RegExp(escaped, 'g')) || []).length;
    if (count > 0) {
      total += Math.min(count, 12);
    }
  }
  return total;
}

function excerpt(file, terms) {
  const fullPath = path.join(docsDir, file);
  const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);
  const lowerTerms = terms.flatMap(variants);
  let hit = lines.findIndex((line) => lowerTerms.some((term) => line.toLowerCase().includes(term)));
  if (hit === -1) {
    hit = 0;
  }
  const start = Math.max(0, hit - 3);
  const end = Math.min(lines.length, hit + 8);
  return lines.slice(start, end).join('\n');
}

const args = parseArgs(process.argv.slice(2));
if (args.help || args.query.length === 0) {
  usage();
  process.exit(args.help ? 0 : 1);
}

const index = JSON.parse(fs.readFileSync(searchIndexPath, 'utf8'));
const terms = args.query.join(' ').toLowerCase().split(/\s+/).filter(Boolean);

const matches = index
  .filter((entry) => !args.section || entry.section === args.section)
  .map((entry) => ({ entry, score: score(entry, terms) + bodyScore(entry, terms) }))
  .filter((item) => item.score > 0)
  .sort((a, b) => b.score - a.score || a.entry.link.localeCompare(b.entry.link))
  .slice(0, args.limit);

if (matches.length === 0) {
  console.log('No matches.');
  process.exit(2);
}

for (const { entry, score: value } of matches) {
  console.log(`${entry.title} | score=${value}`);
  console.log(`  reference: references/${entry.file}`);
  console.log(`  source: ${entry.url}`);
  if (entry.apiSections.length) {
    console.log(`  api: ${entry.apiSections.slice(0, 8).join(', ')}`);
  }
  if (args.show) {
    console.log('');
    console.log(excerpt(entry.file, terms));
  }
  console.log('');
}
