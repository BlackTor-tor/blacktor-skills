#!/usr/bin/env node
// Validates one Agent Skill directory: SKILL.md frontmatter, naming, description,
// size, file references, and agents/openai.yaml. Node.js 18+; npm ci --prefix scripts.
import fs from 'node:fs';
import path from 'node:path';

let YAML;
const HELP = `Usage: node scripts/validate-skill.mjs <skill-dir> [--target portable|claude-code|codex]

Validates an Agent Skill directory and prints one JSON object to stdout:
{ ok, skill, target, name, stats, errors[], warnings[] }

Install the pinned YAML parser first: npm ci --prefix scripts
Regression checks: npm test --prefix scripts (validate-skill.test.mjs)

Targets:
  portable     (default) Rules shared by the agentskills.io spec,
               claude.ai uploads, and the Skills API.
  claude-code  Also accepts Claude Code extension fields.
  codex        Only the fields Codex's bundled quick_validate.py accepts.

Exit codes:
  0  no errors (warnings may remain)
  1  validation errors found
  2  usage, dependency, or file access error

Examples:
  node scripts/validate-skill.mjs ./my-skill
  node scripts/validate-skill.mjs ~/.claude/skills/deploy --target claude-code`;

// https://agentskills.io/specification
const SPEC_FIELDS = ['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'];
// Claude Code frontmatter reference: https://code.claude.com/docs/en/skills
const CLAUDE_CODE_FIELDS = [
  'when_to_use', 'argument-hint', 'arguments', 'disable-model-invocation', 'user-invocable',
  'disallowed-tools', 'model', 'effort', 'context', 'agent', 'background', 'hooks', 'paths', 'shell',
];
// Allowed set in Codex's .system/skill-creator/scripts/quick_validate.py.
const CODEX_FIELDS = ['name', 'description', 'license', 'allowed-tools', 'metadata'];
const TARGET_FIELDS = {
  portable: SPEC_FIELDS,
  'claude-code': [...SPEC_FIELDS, ...CLAUDE_CODE_FIELDS],
  codex: CODEX_FIELDS,
};
const CLAUDE_CODE_ENUMS = { context: ['fork'], effort: ['low', 'medium', 'high', 'xhigh', 'max'], shell: ['bash', 'powershell'] };
const CLAUDE_CODE_BOOLEANS = ['disable-model-invocation', 'user-invocable', 'background'];
const BOOLEAN_WORDS = /^(true|false|yes|no|on|off|1|0)$/i;

const MAX_NAME_CHARS = 64; // spec hard limit
const MAX_DESCRIPTION_CHARS = 1024; // spec hard limit
const MAX_COMPATIBILITY_CHARS = 500; // spec hard limit
const MAX_LISTING_CHARS = 1536; // Claude Code truncates description + when_to_use here
const MAX_SKILL_LINES = 500; // spec recommendation for SKILL.md
const MAX_BODY_TOKENS = 5000; // spec recommendation for the instructions body
const TOC_MIN_LINES = 100; // Claude docs: reference files longer than this need a table of contents
const SHORT_DESCRIPTION_CHARS = [25, 64]; // Codex guidance for interface.short_description
const HUMAN_DOCS = /^(readme|changelog|install(ation)?(_guide)?|contributing)\.md$/i;
const RESOURCE_DIRS = ['scripts', 'references', 'assets'];
const SKILL_PATH = /^(?:\.\/)?(?:\$\{CLAUDE_SKILL_DIR\}\/)?((?:scripts|references|assets|agents|evals)[\\/][^\s"'`<>*?{}[\]|,;()]+)$/;
// Whitespace and CJK punctuation separate path tokens ("references/、scripts/" is two tokens).
const TOKEN_SEPARATORS = /[\s、，。；：！？（）]+/;

const errors = [];
const warnings = [];
const stats = {};
const report = (list) => (code, message, extra = {}) => list.push({ code, message, ...extra });
const error = report(errors);
const warn = report(warnings);
const chars = (s) => [...s].length;
const fmtList = (items) => (items.length > 5 ? `${items.slice(0, 5).join('；')} 等 ${items.length} 项` : items.join('；'));
const readText = (file) => fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');

class UsageError extends Error {}

function parseArgs(argv) {
  const opts = { target: 'portable', dir: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '--target') opts.target = argv[++i];
    else if (arg.startsWith('--target=')) opts.target = arg.slice('--target='.length);
    else if (arg.startsWith('-')) throw new UsageError(`Unknown option: ${arg}`);
    else if (opts.dir) throw new UsageError(`Expected one skill directory, got an extra argument: ${arg}`);
    else opts.dir = arg;
  }
  if (opts.help) return opts;
  if (!opts.dir) throw new UsageError('Missing <skill-dir>.');
  if (!TARGET_FIELDS[opts.target]) {
    throw new UsageError(`--target must be one of: ${Object.keys(TARGET_FIELDS).join(', ')}. Received: "${opts.target}"`);
  }
  return opts;
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    if (!(err instanceof UsageError)) throw err;
    console.error(`Error: ${err.message}\nRun with --help for usage.`);
    process.exit(2);
  }
  if (opts.help) {
    console.log(HELP);
    return;
  }
  try {
    YAML = await import('yaml');
  } catch (err) {
    if (err.code !== 'ERR_MODULE_NOT_FOUND') throw err;
    console.error('Error: YAML parser missing. Run npm ci --prefix scripts from the create-agent-skill directory.');
    process.exit(2);
  }
  const root = path.resolve(opts.dir);
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    console.error(`Error: skill directory not found: ${root}`);
    process.exit(2);
  }
  const result = validateSkill(root, opts.target);
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.ok ? 0 : 1);
}

// Parse syntax and scalar types with a maintained YAML parser. Keep top-level
// source locations so schema errors point to the original SKILL.md line.
function parseYaml(lines, firstLineNo, version = '1.2') {
  const data = Object.create(null);
  const problems = [];
  const lineCounter = new YAML.LineCounter();
  const doc = YAML.parseDocument(lines.join('\n'), { lineCounter, uniqueKeys: true, version });
  const position = (node) => firstLineNo - 1 + lineCounter.linePos(node?.range?.[0] ?? 0).line;
  for (const issue of [...doc.errors, ...doc.warnings]) {
    const line = firstLineNo - 1 + (issue.linePos?.[0]?.line ?? 1);
    // Unknown tags also fail closed: silently treating them as strings can
    // disagree with the target client's YAML parser.
    problems.push({ code: 'yaml-syntax', message: issue.message, line });
  }
  if (problems.length) return { data, problems };
  if (!YAML.isMap(doc.contents)) {
    problems.push({ code: 'yaml-mapping', message: 'YAML 顶层必须是字段映射', line: firstLineNo });
    return { data, problems };
  }
  let parsed;
  try {
    // Bound alias expansion, and preserve key types for metadata validation.
    parsed = doc.toJS({ mapAsMap: true, maxAliasCount: 100 });
  } catch (err) {
    problems.push({ code: 'yaml-syntax', message: err.message, line: firstLineNo });
    return { data, problems };
  }
  for (const pair of doc.contents.items) {
    if (!YAML.isScalar(pair.key) || typeof pair.key.value !== 'string') {
      problems.push({ code: 'yaml-key-type', message: 'YAML 顶层字段名必须是字符串', line: position(pair.key) });
      continue;
    }
    const key = pair.key.value;
    const value = parsed.get(key);
    const kind = value === null ? 'null' : value instanceof Map ? 'map' : Array.isArray(value) ? 'list' : typeof value === 'string' ? 'scalar' : typeof value;
    data[key] = { kind, value, line: position(pair.key) };
    if (pair.value?.type === 'PLAIN' && pair.value.comment) {
      problems.push({ code: 'yaml-comment', message: `${key} 的 # 后内容是注释，不属于字段值；如果需要保留，请给整个值加引号`, severity: 'warning', line: position(pair.key) });
    }
  }
  return { data, problems };
}

function validateSkill(root, target) {
  const result = (name = null) => ({ ok: errors.length === 0, skill: root, target, name, stats, errors, warnings });
  const entries = fs.readdirSync(root);
  if (!entries.includes('SKILL.md')) {
    const near = entries.find((e) => e.toLowerCase() === 'skill.md');
    error('skill-md-missing', near ? `文件名必须是大写的 SKILL.md，当前是 ${near}` : '技能目录中没有 SKILL.md');
    return result();
  }
  const raw = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
  if (raw.charCodeAt(0) === 0xfeff) {
    error('bom', 'SKILL.md 以 UTF-8 BOM 开头：Codex 的 quick_validate.py 会报 No YAML frontmatter found；请保存为无 BOM 的 UTF-8');
  }
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = text.split('\n');
  if (lines.at(-1) === '') lines.pop();
  stats.skillMdLines = lines.length;
  if (!/^---\s*$/.test(lines[0] ?? '')) {
    error('frontmatter-missing', 'SKILL.md 第一行必须是 ---，后面紧跟 YAML frontmatter');
    return result();
  }
  const close = lines.findIndex((l, idx) => idx > 0 && /^---\s*$/.test(l));
  if (close < 0) {
    error('frontmatter-unclosed', 'frontmatter 缺少结尾的 --- 行');
    return result();
  }

  // Codex quick_validate.py uses PyYAML's YAML 1.1 scalar resolution. Portable
  // output must also survive that parser; Claude Code uses YAML 1.2.
  const { data: fm, problems } = parseYaml(lines.slice(1, close), 2, target === 'claude-code' ? '1.2' : '1.1');
  for (const p of problems) (p.severity === 'warning' ? warn : error)(p.code, p.message, { line: p.line });
  if (problems.some((p) => p.severity !== 'warning')) {
    warn('yaml-consequence', 'frontmatter 无法被标准 YAML 解析时，Claude Code 会以空元数据加载（技能不会被自动触发），Codex 和 claude.ai 的校验会失败');
  }
  const name = checkFrontmatter(fm, root, target);
  checkBody(lines, close + 1);
  checkResources(root, text, entries);
  checkOpenaiYaml(root, name);
  return result(name);
}

function stringField(fm, key) {
  const field = fm[key];
  if (!field) return null;
  if (field.kind !== 'scalar') {
    error(`${key}-type`, `${key} 必须是字符串，当前是 ${field.kind}；字符串值请加引号`, { line: field.line });
    return null;
  }
  return field.value;
}

function checkFrontmatter(fm, root, target) {
  const allowed = TARGET_FIELDS[target];
  for (const [key, field] of Object.entries(fm)) {
    if (allowed.includes(key)) continue;
    const at = { line: field.line };
    if (target === 'claude-code') warn('unknown-field', `Claude Code 不认识字段 "${key}"，会静默忽略；检查拼写`, at);
    else if (CLAUDE_CODE_FIELDS.includes(key)) {
      error('non-portable-field', `"${key}" 是 Claude Code 扩展字段：claude.ai 和 Skills API 上传会报错，Codex 校验也不接受；只给 Claude Code 用时改用 --target claude-code`, at);
    } else error('unknown-field', `字段 "${key}" 不在 ${target} 允许的字段中：${allowed.join(', ')}`, at);
  }
  if (target === 'portable' && fm.compatibility) {
    warn('codex-compatibility', 'Codex 自带的 quick_validate.py 不接受 compatibility；需要通过 Codex 校验时，把环境要求写进正文', { line: fm.compatibility.line });
  }

  const dirName = path.basename(root);
  const name = stringField(fm, 'name');
  if (!fm.name) {
    if (target === 'claude-code') warn('name-missing', `未设置 name，Claude Code 会使用目录名 "${dirName}"；其他平台要求必填`);
    else error('name-missing', 'frontmatter 缺少必填字段 name');
  }
  if (name !== null) {
    const at = { line: fm.name.line };
    const namingIssue = target === 'claude-code' ? warn : error;
    if (chars(name) < 1 || chars(name) > MAX_NAME_CHARS) namingIssue('name-length', `可移植 name 长度须在 1–${MAX_NAME_CHARS} 之间，当前 ${chars(name)}`, at);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) namingIssue('name-format', `可移植 name 只能含小写字母、数字和单个连字符，当前 "${name}"`, at);
    if (name !== dirName) namingIssue('name-dir-mismatch', `开放规范要求 name "${name}" 与目录名 "${dirName}" 一致；Claude Code 支持别名`, at);
  }
  const effective = name || dirName;
  if (/anthropic|claude/.test(effective)) {
    (target === 'portable' ? error : warn)('name-reserved', `名称 "${effective}" 含 Claude 平台保留字 anthropic 或 claude，上传到 claude.ai 或 Skills API 会被拒绝`);
  }
  const normalizedDir = dirName.toLowerCase();
  if (normalizedDir === 'synced' || normalizedDir === 'anthropic-skills' || normalizedDir.startsWith('anthropic-skills:')) {
    (target === 'codex' ? warn : error)('name-reserved-dir', 'Claude Code 保留 synced、anthropic-skills 及 anthropic-skills: 前缀目录，不会加载这些目录下的自定义技能');
  }
  if (name !== null && /^anthropic-skills(?::|$)/i.test(name)) {
    (target === 'codex' ? warn : error)('name-reserved-namespace', 'Claude Code 保留 anthropic-skills 及 anthropic-skills: 命名空间，frontmatter name 也不能使用');
  }

  const description = stringField(fm, 'description');
  if (!fm.description) {
    if (target === 'claude-code') warn('description-missing', '未设置 description，Claude Code 会改用正文第一行，Agent 难以判断何时使用');
    else error('description-missing', 'frontmatter 缺少必填字段 description');
  }
  if (description !== null) {
    const at = { line: fm.description.line };
    const n = chars(description);
    stats.descriptionChars = n;
    const descriptionIssue = target === 'claude-code' ? warn : error;
    if (!description.trim()) descriptionIssue('description-empty', 'description 不能为空或只有空白', at);
    if (n > MAX_DESCRIPTION_CHARS) descriptionIssue('description-length', `description 有 ${n} 个字符，可移植上限 ${MAX_DESCRIPTION_CHARS}`, at);
    if (/[<>]/.test(description)) {
      descriptionIssue('description-angle-brackets', 'description 含 < 或 >：Claude Code 会转义显示，Codex 校验会拒绝；可移植占位符使用 [方括号]', at);
    }
    const persons = new Set(description.match(/\b(?:I|[Mm]e|[Mm]y|[Ww]e|[Oo]ur|[Yy]ou|[Yy]our)\b|[我你您]/g) ?? []);
    if (persons.size) warn('description-person', `description 含第一或第二人称（${[...persons].join(', ')}），改用第三人称或 "Use when ..."`, at);
    if (n > 0 && !/use (this skill )?(when|for|to|if)\b|when (the )?user|适用|用于|当.{0,40}时|触发/i.test(description)) {
      warn('description-no-trigger', 'description 没写何时使用（如 "Use when ..."），Agent 难以判断何时加载', at);
    }
    const whenToUse = fm.when_to_use ? stringField(fm, 'when_to_use') ?? '' : '';
    if (target === 'claude-code' && n + chars(whenToUse) > MAX_LISTING_CHARS) {
      warn('listing-truncated', `description 与 when_to_use 合计超过 ${MAX_LISTING_CHARS} 字符，Claude Code 的技能列表会截掉末尾`, at);
    }
  }

  const compatibility = stringField(fm, 'compatibility');
  if (compatibility !== null && (chars(compatibility) < 1 || chars(compatibility) > MAX_COMPATIBILITY_CHARS)) {
    error('compatibility-length', `compatibility 必须为 1–${MAX_COMPATIBILITY_CHARS} 个字符，当前 ${chars(compatibility)}`, { line: fm.compatibility.line });
  }
  stringField(fm, 'license');
  if (fm.metadata) {
    if (fm.metadata.kind !== 'map') error('metadata-type', 'metadata 必须是字符串到字符串的映射', { line: fm.metadata.line });
    else if (target !== 'claude-code' && [...fm.metadata.value].some(([key, value]) => typeof key !== 'string' || typeof value !== 'string')) {
      error('metadata-entry-type', 'metadata 的每个键和值都必须是字符串；数字和布尔值请加引号', { line: fm.metadata.line });
    }
  }
  const tools = fm['allowed-tools'];
  if (tools && target !== 'claude-code' && tools.kind !== 'scalar') {
    error('allowed-tools-format', '规范要求 allowed-tools 是空格分隔的字符串，列表写法只有 Claude Code 支持', { line: tools.line });
  }
  if (target === 'claude-code') {
    for (const key of CLAUDE_CODE_BOOLEANS) {
      if (fm[key] && !BOOLEAN_WORDS.test(String(fm[key].value))) warn('claude-code-boolean', `${key} 应为 true 或 false`, { line: fm[key].line });
    }
    for (const [key, values] of Object.entries(CLAUDE_CODE_ENUMS)) {
      if (fm[key] && !values.includes(String(fm[key].value))) warn('claude-code-enum', `${key} 应为 ${values.join(' / ')} 之一`, { line: fm[key].line });
    }
  }
  return effective;
}

function checkBody(lines, start) {
  const body = lines.slice(start).join('\n');
  stats.bodyLines = lines.length - start;
  stats.bodyTokensEstimate = estimateTokens(body);
  if (lines.length > MAX_SKILL_LINES) warn('skill-too-long', `SKILL.md 有 ${lines.length} 行，建议不超过 ${MAX_SKILL_LINES} 行；把条件性细节移到 references/`);
  if (stats.bodyTokensEstimate > MAX_BODY_TOKENS) warn('body-too-long', `正文约 ${stats.bodyTokensEstimate} token（粗略估算），建议不超过 ${MAX_BODY_TOKENS}`);
  let fence = null;
  const placeholders = [];
  for (const [idx, line] of lines.entries()) {
    const marker = line.match(/^\s*(?:[-*+]\s+|\d+[.)]\s+)?(`{3,}|~{3,})(.*)$/);
    if (idx >= start && marker) {
      if (!fence) fence = { char: marker[1][0], len: marker[1].length, line: idx + 1 };
      else if (marker[1][0] === fence.char && marker[1].length >= fence.len && !marker[2].trim()) fence = null;
      continue;
    }
    if (!fence && /\[TODO\b/i.test(stripInlineCode(line))) placeholders.push(idx + 1);
  }
  if (fence) error('unclosed-fence', `第 ${fence.line} 行开始的代码块没有闭合`, { line: fence.line });
  if (placeholders.length) error('placeholder', `还有未替换的 [TODO] 占位符（第 ${placeholders.slice(0, 10).join(', ')} 行）`, { line: placeholders[0] });
}

// Rough estimate: about 4 characters per token for Latin text, 1 token per CJK character.
function estimateTokens(s) {
  const cjk = (s.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]/g) ?? []).length;
  return Math.round(cjk + (s.length - cjk) / 4);
}

function stripInlineCode(line) {
  return line.replace(/(`+)[^`]*?\1/g, '');
}

// Paths the SKILL.md points at: markdown link targets, plus skill-relative paths
// inside inline code and code blocks (scripts/, references/, assets/, agents/, evals/).
function collectRefs(text) {
  const refs = [];
  let inFence = false;
  const mention = (token, line) => {
    const cleaned = token.replace(/^["'(]+|["'),.;:!?。，；：！？、）]+$/g, '');
    const m = cleaned.match(SKILL_PATH);
    if (m) refs.push({ path: m[1].replace(/\/+$/, ''), kind: 'mention', line });
  };
  for (const [idx, line] of text.split('\n').entries()) {
    const lineNo = idx + 1;
    if (/^\s*(?:[-*+]\s+|\d+[.)]\s+)?(`{3,}|~{3,})/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) {
      for (const token of line.split(TOKEN_SEPARATORS)) mention(token, lineNo);
      continue;
    }
    for (const m of line.matchAll(/\[[^\]]*\]\(\s*(?:<([^>\n]*)>|([^<>\s)]+))[^)]*\)/g)) {
      let target = (m[1] ?? m[2]).split('#')[0].split('?')[0];
      try {
        target = decodeURIComponent(target);
      } catch {
        // Keep the raw target when it is not valid percent-encoding.
      }
      if (target && !/^([a-z][\w+.-]*:|\/|~)/i.test(target)) refs.push({ path: target.replace(/^\.\//, ''), kind: 'link', line: lineNo });
    }
    for (const m of line.matchAll(/`([^`]+)`/g)) for (const token of m[1].split(TOKEN_SEPARATORS)) mention(token, lineNo);
  }
  return refs;
}

function listFiles(dir, prefix = '') {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '__pycache__', '.git'].includes(entry.name)) continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...listFiles(path.join(dir, entry.name), rel));
    else out.push(rel);
  }
  return out;
}

function checkResources(root, skillText, entries) {
  const exists = (rel) => fs.existsSync(path.join(root, ...rel.split('/')));
  const missingLinks = [];
  const missingMentions = [];
  for (const ref of collectRefs(skillText)) {
    if (ref.path.includes('\\')) warn('windows-path', `路径 "${ref.path}" 用了反斜杠，请改用正斜杠`, { line: ref.line });
    else if (!exists(ref.path)) (ref.kind === 'link' ? missingLinks : missingMentions).push(`${ref.path}（第 ${ref.line} 行）`);
  }
  if (missingLinks.length) error('missing-file', `SKILL.md 链接的文件不存在：${fmtList(missingLinks)}`);
  if (missingMentions.length) warn('missing-file-mention', `SKILL.md 提到的路径不存在（只是示例或运行后才生成的文件可忽略）：${fmtList(missingMentions)}`);

  const humanDocs = entries.filter((e) => HUMAN_DOCS.test(e));
  if (humanDocs.length) warn('human-docs', `技能目录里有给人看的文档：${humanDocs.join(', ')}；Agent 用不到，只会增加维护负担`);

  const files = Object.fromEntries(RESOURCE_DIRS.map((d) => [d, listFiles(path.join(root, d)).map((f) => `${d}/${f}`)]));
  const refDocs = files.references.filter((f) => f.endsWith('.md'));
  const refTexts = Object.fromEntries(refDocs.map((f) => [f, readText(path.join(root, f))]));
  const textFile = /\.(md|txt|json|ya?ml|toml|mjs|cjs|js|ts|py|sh|ps1)$/i;
  const otherTexts = Object.fromEntries(
    [...files.scripts, ...files.assets].filter((f) => textFile.test(f)).map((f) => [f, readText(path.join(root, f))]),
  );
  const yamlFile = path.join(root, 'agents', 'openai.yaml');
  const yamlText = fs.existsSync(yamlFile) ? readText(yamlFile) : '';
  // A file counts as referenced when its path, its file name, or one of its parent folders appears.
  const mentioned = (rel, haystacks) => {
    const parts = rel.split('/');
    const needles = [rel, parts.at(-1)];
    for (let k = 2; k < parts.length; k++) needles.push(`${parts.slice(0, k).join('/')}/`);
    return haystacks.some((h) => needles.some((n) => h.includes(n)));
  };
  const orphanRefs = files.references.filter((f) => !mentioned(f, [skillText]));
  const orphanOther = [...files.scripts, ...files.assets].filter((f) => {
    // Dependency manifests and ignore rules support execution without being
    // separate resources that the agent needs instructions to open.
    if (/^scripts\/(?:package(?:-lock)?\.json|\.gitignore)$/.test(f)) return false;
    const others = Object.entries(otherTexts).filter(([o]) => o !== f).map(([, t]) => t);
    return !mentioned(f, [skillText, ...Object.values(refTexts), yamlText, ...others]);
  });
  if (orphanRefs.length) warn('unreferenced-reference', `SKILL.md 没有提到这些参考文件，Agent 不会知道它们存在：${fmtList(orphanRefs)}`);
  if (orphanOther.length) warn('unreferenced-file', `技能的文本文件中都没有提到：${fmtList(orphanOther)}`);

  const nested = files.references.filter((f) => f.split('/').length > 2);
  if (nested.length) warn('nested-references', `references/ 下有 ${nested.length} 个文件在子目录中，建议保持一层，例如 ${nested[0]}`);
  const chained = [];
  const noToc = [];
  for (const [file, text] of Object.entries(refTexts)) {
    const targets = refDocs.filter((o) => o !== file && text.includes(o.split('/').at(-1)));
    if (targets.length) chained.push(`${file} → ${targets.length > 3 ? `${targets.slice(0, 3).join('、')} 等 ${targets.length} 个` : targets.join('、')}`);
    const fileLines = text.split('\n');
    if (fileLines.length > TOC_MIN_LINES && !/(目录|contents)/i.test(fileLines.slice(0, 40).join('\n'))) noToc.push(`${file}（${fileLines.length} 行）`);
  }
  if (chained.length) warn('reference-chain', `参考文件之间互相引用，Agent 可能只读到一部分；改为由 SKILL.md 直接链接：${fmtList(chained)}`);
  if (noToc.length) warn('reference-no-toc', `超过 ${TOC_MIN_LINES} 行的参考文件顶部缺少目录：${fmtList(noToc)}`);
}

function checkOpenaiYaml(root, name) {
  const file = path.join(root, 'agents', 'openai.yaml');
  if (!fs.existsSync(file)) return;
  const at = { file: 'agents/openai.yaml' };
  const lines = readText(file).split('\n');
  const { data, problems } = parseYaml(lines, 1);
  for (const p of problems) (p.severity === 'warning' ? warn : error)('openai-yaml-syntax', `agents/openai.yaml：${p.message}`, { ...at, line: p.line });
  if (problems.some((p) => p.severity !== 'warning')) return;
  if (data.interface && data.interface.kind !== 'map') {
    error('openai-interface-type', 'agents/openai.yaml 的 interface 必须是字段映射', at);
    return;
  }
  const ui = Object.fromEntries(data.interface?.value ?? []);
  const stringKeys = ['display_name', 'short_description', 'default_prompt', 'icon_small', 'icon_large', 'brand_color'];
  for (const key of stringKeys) {
    if (ui[key] !== undefined && typeof ui[key] !== 'string') {
      error('openai-interface-value-type', `interface.${key} 必须是字符串`, at);
      delete ui[key];
    }
  }
  if (data.policy) {
    if (data.policy.kind !== 'map') error('openai-policy-type', 'agents/openai.yaml 的 policy 必须是字段映射', at);
    else {
      const implicit = data.policy.value.get('allow_implicit_invocation');
      if (implicit !== undefined && typeof implicit !== 'boolean') {
        error('openai-policy-value-type', 'policy.allow_implicit_invocation 必须是布尔值 true 或 false', at);
      }
    }
  }
  if (ui.default_prompt !== undefined && !ui.default_prompt.includes(`$${name}`)) {
    warn('openai-default-prompt', `interface.default_prompt 应写出 $${name}，Codex 用它显式调用技能`, at);
  }
  if (ui.short_description !== undefined) {
    const n = chars(ui.short_description);
    const [min, max] = SHORT_DESCRIPTION_CHARS;
    if (n < min || n > max) warn('openai-short-description', `interface.short_description 有 ${n} 个字符，建议 ${min}–${max}`, at);
  }
  for (const key of ['icon_small', 'icon_large']) {
    if (ui[key] && !fs.existsSync(path.join(root, ui[key]))) warn('openai-icon-missing', `interface.${key} 指向的文件不存在：${ui[key]}`, at);
  }
  const unquoted = lines
    .map((l, i) => [l, i + 1])
    .filter(([l]) => /^\s+[\w-]+:\s+[^\s"'#|>[{]/.test(l) && !/:\s+(true|false|-?\d+(\.\d+)?)\s*(#.*)?$/.test(l));
  if (unquoted.length) warn('openai-yaml-unquoted', `Codex 要求字符串值加引号（第 ${unquoted.map(([, n]) => n).join(', ')} 行）`, at);
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exitCode = 2;
});
