# 平台差异与字段参考

## 目录

- 字段兼容性
- Claude Code：位置、行为、扩展字段、正文变量
- Codex：位置、行为、agents/openai.yaml
- claude.ai 与 Skills API

## 字段兼容性

| 字段 | 开放规范 | Claude Code | claude.ai / Skills API | Codex quick_validate |
| --- | --- | --- | --- | --- |
| `name` | 必填 | 可选，默认取目录名 | 必填 | 必填 |
| `description` | 必填 | 推荐 | 必填 | 必填 |
| `license` | 可选 | 接受但不生效 | 可选 | 可选 |
| `compatibility` | 可选，不超过 500 字符 | 接受但不生效 | 可选 | 不接受 |
| `metadata` | 可选，字符串到字符串的映射 | 接受但不生效 | 可选 | 可选 |
| `allowed-tools` | 实验性，空格分隔的字符串 | 预授权工具 | 可选 | 可选 |
| 其他字段 | 无 | 见下文扩展字段 | 上传直接报错 | 报错 |

- `compatibility` 只在有特殊环境要求时写，例如 `Requires git, docker, jq, and internet access`。技能需要通过 Codex 校验时，把这些要求写进正文。
- `metadata` 的键名要足够独特，避免与客户端字段冲突，不要复用 `paths` 等字段名。

## Claude Code

### 位置

| 范围 | 路径 |
| --- | --- |
| 个人 | `~/.claude/skills/技能名/SKILL.md` |
| 项目 | `.claude/skills/技能名/SKILL.md`，从启动目录向上到仓库根的每一层都会加载 |
| 插件 | `插件目录/skills/技能名/SKILL.md`，以 `/插件名:技能名` 调用 |

同名时企业级优先于个人级，个人级优先于项目级。`synced` 目录名不分大小写地保留给同步技能；`anthropic-skills` 及 `anthropic-skills:` 命名空间也不能用于自定义技能目录或 frontmatter `name`，具体条件见 [Claude Code 技能文档](https://code.claude.com/docs/en/skills)。

### 行为

- 只有文件第一行就是 `---` 时才读取 frontmatter。YAML 解析失败时技能照样加载，但元数据全空，只能用 `/技能名` 手动调用。
- 不认识的字段会被静默忽略，字段名拼错不会报错。
- Claude Code 支持 `name` 与目录名不同；其描述可超过开放规范的 1,024 字符，尖括号会转义显示。仅面向该客户端时，这些属于可移植性警告，不等于 YAML 无效。
- 技能列表中 description 加 when_to_use 截断到 1,536 字符；技能很多时，最不常用技能的描述会先被丢掉。
- 技能被调用后，内容一直留在对话里，后续轮次不会重读文件。上下文压缩后每个技能保留前 5,000 token，所有技能共享 25,000 token。
- `claude plugin validate .claude/skills` 能找出 frontmatter 解析失败的技能。
- 增删改个人或项目技能后，当前会话会自动检测到变化；新技能没出现时运行 `/reload-skills`。

### 扩展字段

| 字段 | 作用 |
| --- | --- |
| `when_to_use` | 追加在 description 后面的触发说明，一起计入 1,536 字符 |
| `disable-model-invocation: true` | 只能由用户 `/技能名` 调用，描述不进入上下文；适合部署、提交、发消息 |
| `user-invocable: false` | 只能由 Claude 调用，不出现在 `/` 菜单；适合背景知识 |
| `allowed-tools` | 调用技能的这一轮内免确认的工具，用户发出下一条消息后失效；不限制其他工具 |
| `disallowed-tools` | 技能生效期间移除的工具 |
| `argument-hint`、`arguments` | 自动补全时的参数提示；命名参数，按位置映射 |
| `context: fork`、`agent`、`background` | 在子代理中运行；子代理类型；设为 `false` 时等待子代理结果 |
| `model`、`effort` | 本轮使用的模型和推理强度 |
| `paths` | 只在处理匹配这些 glob 的文件时激活 |
| `hooks`、`shell` | 技能注册的 hooks；注入命令用 `bash` 还是 `powershell` |

字段名必须与上表完全一致。布尔字段接受 `true`/`false`、`yes`/`no`、`on`/`off`、`1`/`0`。

### 正文变量与动态注入

只在 Claude Code 中生效：

- `$ARGUMENTS` 是全部调用参数，`$0`、`$1` 是按位置的参数，`${CLAUDE_SKILL_DIR}` 是技能目录，用来引用自带脚本。
- `` !`git diff HEAD` `` 这样的行会在 Claude 读取技能前执行，并用命令输出替换该行。

免确认运行自带脚本：`allowed-tools` 与正文用同一个变量写出完整命令。

```yaml
allowed-tools: Bash("${CLAUDE_SKILL_DIR}/scripts/render.sh" *)
```

## Codex

### 位置

| 范围 | 路径 |
| --- | --- |
| 仓库 | 从当前目录向上到仓库根，每一层的 `.agents/skills/` |
| 用户 | `~/.agents/skills/`；Codex 自带的 skill-creator 使用 `$CODEX_HOME/skills`（默认 `~/.codex/skills`） |
| 管理员 | `/etc/codex/skills` |
| 系统 | 随 Codex 提供，例如 `skill-creator`、`skill-installer` |

同名技能不会合并，会同时出现在选择器里。支持用符号链接指向的技能目录。

### 行为

- 显式调用用 `$技能名` 或 `/skills`；隐式调用依赖 description 匹配。
- 初始技能列表默认最多占上下文窗口的 2%（窗口大小未知时为 8,000 字符）。超出时先缩短描述，再省略部分技能。可用配置项 `skills.max_context_tokens` 调整，最多 10,000 token。
- 会自动检测技能变化；更新没生效时重启 Codex。
- 不删除而禁用某个技能，在 `~/.codex/config.toml` 中写：

```toml
[[skills.config]]
path = "/path/to/skill/SKILL.md"
enabled = false
```

- 较旧版本的 `quick_validate.py` 曾使用系统默认编码读取文件；遇到中文解码错误时用 `python -X utf8` 运行。新版已明确按 UTF-8 读取。

### agents/openai.yaml

可选文件，供界面展示和调用策略使用，Agent 不读取：

```yaml
interface:
  display_name: "面向用户的名称"
  short_description: "25–64 字符的简短说明"
  icon_small: "./assets/small-logo.svg"
  icon_large: "./assets/large-logo.png"
  brand_color: "#3B82F6"
  default_prompt: "Use $skill-name to ..."
policy:
  allow_implicit_invocation: true
dependencies:
  tools:
    - type: "mcp"
      value: "openaiDeveloperDocs"
      description: "OpenAI Docs MCP server"
      transport: "streamable_http"
      url: "https://developers.openai.com/mcp"
```

- 所有字符串值加引号，键不加引号；`default_prompt` 是一句示例请求，必须写出 `$技能名`。
- `allow_implicit_invocation` 默认为 `true`；设为 `false` 后只能用 `$技能名` 显式调用。只在用户明确要求时设置。
- 图标放在技能的 `assets/` 下，路径相对技能目录。
- 只写用户提供或要求的界面字段。更新已有文件时保留 `policy`、`dependencies` 等无关字段。
- 要分发给他人安装，或与连接器一起发布时，打包成插件。

加载位置与当前客户端行为以 [Codex Skills 官方文档](https://developers.openai.com/codex/skills/) 为准；本节的字段校验集合是随附 `quick_validate.py` 的规则，不能据此断言所有 Codex 版本的运行时行为。

## claude.ai 与 Skills API

- 只接受开放规范的六个字段：`name`、`description`、`license`、`compatibility`、`metadata`、`allowed-tools`。出现其他字段时上传失败，报错 `Unexpected key(s) in SKILL.md frontmatter`。
- `name` 不能含 XML 标签和保留字 `anthropic`、`claude`；`description` 不能含 XML 标签。
- Claude Code 独有的正文功能（`$ARGUMENTS`、`!` 命令注入）在这里不生效。
- 运行环境：claude.ai 可以从 npm、PyPI 安装包；Claude API 没有网络，也不能在运行时安装包。在 SKILL.md 中列出依赖，并确认目标环境可用。
