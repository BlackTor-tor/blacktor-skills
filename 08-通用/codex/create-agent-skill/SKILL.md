---
name: create-agent-skill
description: "Creates, updates, and validates Agent Skills (a SKILL.md plus optional scripts/, references/, assets/) that follow the agentskills.io spec and load in Claude Code and Codex. Use when the user wants to turn a workflow, runbook, repeated prompt, or CLAUDE.md/AGENTS.md procedure into a reusable skill; fix SKILL.md frontmatter; improve a skill's description or triggering; slim down an oversized skill; or add evals for a skill. Also covers requests such as 创建技能, 写一个 skill, 优化 SKILL.md. Don't use for installing or searching third-party skills, building MCP servers or hooks, or editing README, CLAUDE.md, or AGENTS.md themselves."
---

# 创建 Agent Skill

产出一个能被准确触发、加载后不需要猜测就能执行的技能目录。规范细节、平台差异和评估方法放在 `references/`，按下面步骤中的提示按需读取。

## 原则

- **只写 Agent 不知道的**：项目约定、领域流程、反直觉的坑、指定的工具和 API。对每段内容问"删掉它，Agent 会做错吗？"，不会就删。
- **素材来自真实经验**：从一次真实任务的过程（有效步骤、用户的纠正、输入输出格式、补充的上下文）或项目资料（runbook、规范、schema、review 意见、事故复盘、修复提交）中提炼。只凭通用知识写出的技能，内容会是"妥善处理错误"之类的空话。
- **一个技能是一个内聚的工作单元**：太窄会让一个任务同时加载多个技能，太宽则难以精准触发。
- **具体程度匹配脆弱性**：多种做法都可行时，给目标、判断标准和原因；操作脆弱、顺序敏感或有破坏性时，给精确命令或脚本，并写明不要改动参数。
- **给默认方案，不给菜单**：选定一个工具或做法，必要时附一个例外（如"扫描版 PDF 改用 OCR"）。
- **教方法，不写答案**：步骤要能泛化到同类请求，不要写死某一次任务的具体值。

## 工作流程

复制这份清单，逐项推进：

```text
- [ ] 1. 明确范围与素材
- [ ] 2. 写评估用例
- [ ] 3. 确定 name 和存放位置
- [ ] 4. 写 description
- [ ] 5. 写 SKILL.md 正文
- [ ] 6. 拆分 references/、scripts/、assets/
- [ ] 7. 处理平台字段
- [ ] 8. 运行校验脚本
- [ ] 9. 行为验证与迭代
- [ ] 10. 接入仓库索引并交付
```

### 1. 明确范围与素材

- 修改已有技能时，先读完它的 SKILL.md 和被引用的文件；保留现有的 name、调用策略和 metadata，只做针对性修改。
- 确认：2–3 个典型请求、技能产出什么、哪些相邻请求不归它管、可用的真实素材。当前对话刚完成过这个任务时，直接从对话里提炼。
- 缺少领域素材时，列出需要的材料（示例输入输出、内部文档、过去踩过的坑）向用户要，不要用通用最佳实践填充。
- 判断是否值得做成技能：Agent 不加载技能也能稳定完成，就告诉用户可能不需要；内容只是一条始终适用的事实或偏好，建议写进 CLAUDE.md 或 AGENTS.md。
- 只在缺失信息会影响结果、又无法合理推断时提问。

### 2. 写评估用例

新建或大幅改写技能时，先写约 3 个真实请求和期望结果，再写正文，至少一个覆盖边界情况。保存为技能目录下的 `evals/evals.json`，格式见 `references/evaluation.md`。小范围修订优先复用已有用例，只补充此次变化需要的检查；不为措辞修订强制创建整套评估文件。第 9 步用这些请求验证结果。

### 3. 确定 name 和存放位置

- 规则：1–64 字符，只含 `a-z`、`0-9` 和 `-`，不以 `-` 开头或结尾，不含 `--`，与目录名完全一致；不含 `anthropic` 或 `claude`（Claude 平台保留字）。
- 用动作或动名词短语（`migrate-db`、`processing-pdfs`），需要时加工具或领域前缀；不用 `helper`、`utils`、`tools` 这类含糊的名字。
- 查重：目标位置或用户级技能目录里已有同名技能时（例如 Codex 自带的 `skill-creator`），两者会同时出现并争抢触发，换一个名字。
- 位置：用户指定了就照做；否则按 `references/platforms.md` 的位置表选择。放进技能集合仓库时，沿用同级技能的目录布局。

### 4. 写 description

Agent 启动时只看到 name 和 description，description 决定技能会不会被加载。

- 结构：先用第三人称说明能力，再用 "Use when ..." 列出触发场景（包括用户没说出领域词的情况），只在容易误触发时用 "Don't use for ..." 划出与相邻能力的边界。
- 关键用途和触发词放在最前面：技能多时 Codex 会缩短描述，Claude Code 在技能列表中把 description 加 when_to_use 截断到 1,536 字符。
- 跨平台格式要求：非空、不超过 1,024 字符；为通过 Codex 校验，不含 `<`、`>`。第三人称是写作建议，不是 YAML 规则；Claude Code 专属的放宽规则见 `references/platforms.md`。
- 用户用中文提需求时，在英文描述里加几个中文触发词，或直接写中文描述。
- 普通描述建议整体加引号。未加引号的 `: ` 会产生语法歧义，` #` 后会变成注释；`[`、`{` 等可被解析成其他类型。`|`、`>` 则是合法的多行标量语法，需要正确缩进。双引号内的反斜杠需转义，路径优先写正斜杠。不要用手写解析器代替标准 YAML 解析。

差：`description: Helps with documents`

好：`description: "Extracts text and tables from PDF files, fills forms, and merges PDFs. Use when working with PDF files or when the user mentions forms or document extraction. Don't use for Word or Excel files."`

### 5. 写 SKILL.md 正文

从 `assets/SKILL.template.md` 开始，替换或删除所有 `[TODO: …]` 占位符。

- 结构：一两句目的 → 编号步骤 → Gotchas → 错误处理。没有内容的段落直接删掉。
- 步骤用祈使句（"运行…""读取…"），把决策点写成分支："若需要 X，读取某参考文件；否则跳到第 4 步"。
- 同一概念全文只用一个术语，优先用领域原生术语。
- 输出有固定格式时给模板：短模板内联，长模板放 `assets/`。需要统一风格时给 2–3 组输入/输出示例。
- 多步骤流程附可复制的进度清单；质量关键的步骤写成"执行 → 校验 → 修复 → 重跑"循环；批量或破坏性操作先生成结构化计划文件，用脚本对照真实数据校验后再执行。
- Gotchas 留在 SKILL.md：写环境特有、违反常识的事实（软删除字段、同一 ID 在不同服务里叫法不同、健康检查只看进程是否存活）。Agent 碰到问题之前不知道自己需要这些信息，放进 references 很可能读不到。
- 贯穿整个任务的规则写成持续有效的指令（"每次编辑后运行测试"），并把重要指令放在最前面：Claude Code 不会在后续轮次重读技能，上下文压缩后每个技能只保留前 5,000 token。
- 解释原因比堆砌 MUST/NEVER 更有效；绝对措辞只留给安全、数据丢失、权限这类硬约束。
- 删除、部署、发送、改权限等操作会产生外部副作用。执行前核实本次请求是否已授权、目标及范围是否明确；未获授权或范围不明时再询问。不要对用户已明确授权的同一操作重复索要确认。会重试的流程写明停止条件。
- 版本相关行为写明适用版本和核验来源，不把旧版本实现细节当成通则。
- 路径一律用正斜杠，写成相对技能根目录的形式；MCP 工具写完整名 `ServerName:tool_name`；依赖的包和运行时写明安装命令，不要假设已安装。
- 篇幅：整个 SKILL.md 不超过 500 行，正文约 5,000 token 以内。这是上限，不是目标。

### 6. 拆分 references/、scripts/、assets/

- `references/`：只在特定情况下需要的资料（schema、API 细节、分领域规则）。在 SKILL.md 里写明何时读哪个文件，例如"API 返回非 200 时读取 references/api-errors.md"，不要只写"详见 references/"。引用只从 SKILL.md 出发一层，避免 A 引 B、B 再引 C；超过 100 行的文件在顶部加目录；文件名要看得出内容；按领域拆分，让 Agent 只加载相关部分。
- `scripts/`：只为脆弱、重复或要求确定性的操作写脚本。评估中看到 Agent 每次都重写同一段逻辑，就该写脚本了。几个参数就能完成的操作直接写命令并固定版本（如 `npx eslint@9.0.0`）。写脚本前读取 `references/scripts.md`。在 SKILL.md 中说明每个脚本是"运行"还是"作为参考阅读"。
- `assets/`：产出物要用的模板、图片、样板文件，不作为指令加载。
- 技能目录里不放 README、CHANGELOG、安装指南等给人看的文档，也不创建空目录或占位文件。
- 技能有几种互斥的模式时，SKILL.md 只保留共同规则和分流条件，各模式的细节放进独立的参考文件或子技能。

### 7. 处理平台字段

- 默认只用 `name` 和 `description`，需要时加 `license`、`metadata`。这样 Claude Code、Codex、claude.ai 和 Skills API 都能直接使用。
- 需要 Claude Code 扩展字段（`disable-model-invocation`、`allowed-tools`、`context`、`argument-hint`、`paths` 等）、Codex 的 `agents/openai.yaml`，或要确认安装位置时，读取 `references/platforms.md`。
- 默认允许自动触发。技能本身就是一个有副作用的动作（部署、发消息）时，向用户建议改为仅手动调用，由用户决定；不要擅自关闭。
- 目标仓库的同级技能都带 `agents/openai.yaml` 时，也为新技能写一份，`default_prompt` 里写出 `$技能名`。

### 8. 运行校验脚本

需要 Node.js 18+。从 `create-agent-skill/` 技能根目录首次运行时，先执行 `npm ci --prefix scripts` 安装锁文件中固定版本的 YAML 解析器，再运行本技能自带的脚本：

```bash
node scripts/validate-skill.mjs <技能目录> [--target portable|claude-code|codex]
```

- 修改校验器后，运行 `npm test --prefix scripts` 执行回归用例。
- `portable`（默认）按开放规范、claude.ai 上传和 Skills API 的共同要求检查；技能只给 Claude Code 用且用了扩展字段时选 `claude-code`；只给 Codex 用时选 `codex`。
- 输出是一个 JSON：`errors` 全部修复后重跑，直到 `ok` 为 `true`；`warnings` 逐条处理，修复或向用户说明保留的理由。
- 脚本只检查格式、命名、篇幅和文件引用，证明不了技能有用。目标技能自带校验脚本时也要运行。

### 9. 行为验证与迭代

读取 `references/evaluation.md`，按技能的复杂度选做：

1. **逻辑走查**（每次都做）：扮演刚触发技能的 Agent，用第 2 步的请求逐步模拟执行，标出每一处不得不猜的地方（缺参数、缺默认值、分支条件不清），补全后再走一遍。
2. **触发测试**（新技能或改了 description 时）：写应触发的请求和"看起来相关但不该触发"的请求，检查边界。
3. **前向测试**（复杂或高风险技能，且能开子代理或新会话时）：在干净的上下文里只给技能路径和真实请求，不透露预期答案或你的判断；产物写到临时目录。对比有技能和没有技能的结果。

根据观察修改：Agent 走了弯路，说明指令含糊、不适用或选项太多；用户纠正过的错误写进 Gotchas；每次都重写的代码打包成脚本。修改要能泛化，不要为某个用例打补丁；规则越加越多而效果停滞时，试着删掉一些。

### 10. 接入仓库索引并交付

- 技能放在技能集合仓库里时，更新仓库已有的索引（分类 README 表格、根 README 索引等），只改与新技能相关的行。
- 向用户说明：技能位置、触发方式（会自动触发的场景和手动调用命令）、校验结果（包括保留的 warning）、没做的验证。

## 交付前自检

校验脚本查不出这些，逐条确认：

- [ ] description 同时说明了做什么和何时用，用户会自然说出的词在前半部分
- [ ] 每条指令都是 Agent 不被告知就会做错的内容
- [ ] 步骤有先后顺序，每个决策分支都写清了条件和去向
- [ ] 全文术语一致，示例具体而不抽象
- [ ] 每个参考文件都写明了何时读取
- [ ] 外部副作用有授权和范围检查，不对已授权操作重复确认；关键操作后有校验步骤
- [ ] 版本相关行为有适用范围和核验来源
- [ ] 用第 2 步的用例走查时，没有需要猜测的地方

## 错误处理

- 校验报 YAML 错误：给值加双引号，或改用 `>-` 折叠块写多行描述。
- SKILL.md 超过 500 行：把最大的一块条件性内容移到 `references/`，原处留一句何时读取。
- 技能触发过多：收窄 description，写明与相邻技能的边界。触发不足：补充用户的自然说法和间接场景，不要把失败请求里的关键词原样堆进去。
- 用户只说"写个 X 技能"却给不出领域素材：先列出需要的材料；用户确认无法提供时，在交付说明里标出哪些内容是通用假设。

## 规范来源

- [Agent Skills 格式规范](https://agentskills.io/specification)与[创建最佳实践](https://agentskills.io/skill-creation/best-practices)：目录、元数据与渐进式披露。
- [mgechev/skills-best-practices](https://github.com/mgechev/skills-best-practices)：工作流设计与常见反模式，作为建议使用。
- [Claude 技能编写最佳实践](https://platform.claude.com/docs/zh-CN/agents-and-tools/agent-skills/best-practices)：描述、参考拆分和评估。
- [ChatGPT / Codex 创建技能](https://learn.chatgpt.com/zh-Hans/docs/build-skills)：创建流程与本地使用方式。客户端字段和加载行为变化时重新核对官方文档。
