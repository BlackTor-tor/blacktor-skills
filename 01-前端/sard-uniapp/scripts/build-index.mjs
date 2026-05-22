import fs from 'node:fs';
import path from 'node:path';

const skillRoot = path.resolve(import.meta.dirname, '..');
const docsDir = path.join(skillRoot, 'references', 'docs');
const manifestPath = path.join(skillRoot, 'references', 'crawl-manifest.json');
const indexPath = path.join(skillRoot, 'references', 'page-index.md');
const searchIndexPath = path.join(skillRoot, 'references', 'search-index.json');

function read(file) {
  return fs.readFileSync(file, 'utf8');
}

function sectionOf(link) {
  return link.split('/')[1] || 'other';
}

function normalize(text) {
  return text
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function collectHeadings(markdown) {
  return markdown
    .split(/\r?\n/)
    .filter((line) => /^#{1,4}\s+/.test(line))
    .map((line) => {
      const match = line.match(/^(#{1,4})\s+(.+)$/);
      return {
        level: match[1].length,
        text: normalize(match[2]),
      };
    });
}

function collectApiSections(headings) {
  return headings
    .filter((heading) => heading.level === 3 && /(Props|Slots|Emits|Options|方法|构造函数|接口|Config|Response|ErrorResponse|Guard|Route|Locale|Options|Layout|Format|Encoding|ECL|Theme|CSS 变量)/i.test(heading.text))
    .map((heading) => heading.text);
}

function collectKeywords(page, headings, markdown) {
  const tokens = new Set();
  const candidates = [
    page.group,
    page.text,
    page.title,
    page.link.replace(/^\/+/, '').replace(/[/-]/g, ' '),
    ...headings.map((heading) => heading.text),
  ];

  for (const text of candidates) {
    for (const token of String(text || '').split(/[\s,，、:：()（）/|]+/)) {
      const clean = token.trim();
      if (clean && clean.length > 1) {
        tokens.add(clean);
        tokens.add(clean.toLowerCase());
      }
    }
  }

  for (const match of markdown.matchAll(/\b[A-Z][A-Za-z0-9]+(?:Props|Slots|Emits|Options|Config|Response|Guard|Route|Layout|Item|Agent)?\b/g)) {
    tokens.add(match[0]);
    tokens.add(match[0].toLowerCase());
  }

  for (const match of markdown.matchAll(/`([^`\n]{2,80})`/g)) {
    tokens.add(match[1]);
    tokens.add(match[1].toLowerCase());
  }

  return [...tokens].sort((a, b) => a.localeCompare(b));
}

const manifest = JSON.parse(read(manifestPath));
const entries = manifest.map((page) => {
  const docPath = path.join(docsDir, page.file);
  const markdown = read(docPath);
  const headings = collectHeadings(markdown);
  const apiSections = collectApiSections(headings);
  const codeFenceCount = (markdown.match(/```/g) || []).length / 2;
  const tableCount = (markdown.match(/^\| .+ \|$/gm) || []).length;

  return {
    section: sectionOf(page.link),
    group: page.group,
    text: page.text,
    title: page.title,
    link: page.link,
    url: page.url,
    file: `docs/${page.file}`,
    bytes: page.bytes,
    headings,
    apiSections,
    codeFenceCount,
    tableCount,
    keywords: collectKeywords(page, headings, markdown),
  };
});

const sectionStats = entries.reduce((acc, entry) => {
  acc[entry.section] = (acc[entry.section] || 0) + 1;
  return acc;
}, {});

const groupStats = entries.reduce((acc, entry) => {
  const key = `${entry.section} / ${entry.group}`;
  acc[key] = (acc[key] || 0) + 1;
  return acc;
}, {});

const markdown = [
  '# Sard Uniapp Reference Index',
  '',
  'Generated from the local Sard Uniapp documentation snapshot.',
  '',
  '## Coverage',
  '',
  '| Area | Pages |',
  '| --- | --- |',
  ...Object.entries(sectionStats).map(([section, count]) => `| ${section} | ${count} |`),
  '',
  '## Groups',
  '',
  '| Group | Pages |',
  '| --- | --- |',
  ...Object.entries(groupStats).sort(([a], [b]) => a.localeCompare(b)).map(([group, count]) => `| ${group} | ${count} |`),
  '',
  '## Pages',
  '',
  '| Area | Group | Page | Reference | Source |',
  '| --- | --- | --- | --- | --- |',
  ...entries.map((entry) => `| ${entry.section} | ${entry.group} | ${entry.title} | \`${entry.file}\` | ${entry.url} |`),
  '',
  '## API Sections',
  '',
  '| Page | API Sections |',
  '| --- | --- |',
  ...entries
    .filter((entry) => entry.apiSections.length > 0)
    .map((entry) => `| ${entry.title} | ${entry.apiSections.join(', ')} |`),
  '',
].join('\n');

fs.writeFileSync(indexPath, markdown, 'utf8');
fs.writeFileSync(searchIndexPath, JSON.stringify(entries, null, 2), 'utf8');

console.log(JSON.stringify({
  pages: entries.length,
  sectionStats,
  indexPath,
  searchIndexPath,
}, null, 2));
