# 后端与工程 Skills

本目录收录后端工程、调试、测试驱动开发、架构分析、规范驱动开发和 Agent 开发工作流。

## 原创

| 名称 | IDE/工具 | 标记 | 目录 |
| --- | --- | --- | --- |
| jvm-tuning | Codex / Claude Code | 原创 | [codex/jvm-tuning](./codex/jvm-tuning/) |

## 收藏项目

| 名称 | 类型/平台 | 说明 | 标记 | 链接 |
| --- | --- | --- | --- | --- |
| mattpocock/skills | 工程 Skills 集合 | 面向真实工程任务，覆盖诊断、TDD、PRD、Issue 拆解、架构分析和生产力工作流。 | 收藏 | [GitHub](https://github.com/mattpocock/skills) |
| Superpowers | 开发工作流 Skills | 提供从头脑风暴、计划、TDD、调试到验证、评审和分支收尾的严格流程。 | 收藏 | [GitHub](https://github.com/obra/superpowers) |
| OpenSpec | 规范驱动开发 | 面向 AI 编码助手的 Specification-Driven Development 工作流。 | 收藏 | [GitHub](https://github.com/Fission-AI/OpenSpec/) |
| get-shit-done | 上下文/规范工程 | 轻量级元提示与规范驱动开发系统，重点缓解长任务中的上下文退化。 | 收藏 | [GitHub](https://github.com/gsd-build/get-shit-done) |
| andrej-karpathy-skills | Claude Code 配置 | 用“编码前思考、保持简单、外科手术式修改、目标驱动执行”约束编码行为。 | 收藏 | [GitHub](https://github.com/forrestchang/andrej-karpathy-skills) |

## mattpocock/skills 重点技能

| 分组 | 技能 | 适用场景 | 标记 |
| --- | --- | --- | --- |
| Engineering | setup-matt-pocock-skills | 首次接入仓库时扫描工程并建立 Agent 配置。 | 收藏 |
| Engineering | diagnose | 调试 Bug、性能回归和失败测试，先复现、假设、插桩，再修复。 | 收藏 |
| Engineering | tdd | 按 red、green、refactor 循环通过公开接口验证行为。 | 收藏 |
| Engineering | to-prd | 将讨论和代码上下文整理为 PRD。 | 收藏 |
| Engineering | to-issues | 用垂直切片把 PRD 或计划拆成可独立验证的 Issue。 | 收藏 |
| Engineering | triage | 按状态机整理和标注 GitHub/GitLab Issues。 | 收藏 |
| Engineering | grill-with-docs | 基于领域文档追问方案并同步更新上下文。 | 收藏 |
| Engineering | improve-codebase-architecture | 分析模块深度、接口、适配器和架构改进机会。 | 收藏 |
| Engineering | prototype | 用可丢弃原型验证状态、逻辑或 UI 设计问题。 | 收藏 |
| Engineering | zoom-out | 从领域、模块、边界和抽象层级理解陌生代码。 | 收藏 |
| Productivity | caveman | 进入极简压缩表达模式。 | 收藏 |
| Productivity | grill-me | 对方案、设计或计划一次追问一个关键问题。 | 收藏 |
| Productivity | handoff | 生成脱敏的 Agent 会话交接文档。 | 收藏 |
| Productivity | write-a-skill | 创建结构清晰、触发条件明确的新 Skill。 | 收藏 |
| Misc | git-guardrails-claude-code | 为 Claude Code 安装危险 Git 命令拦截 Hook。 | 收藏 |
| Misc | migrate-to-shoehorn | 将测试中的 TypeScript `as` 断言迁移到 shoehorn。 | 收藏 |
| Misc | scaffold-exercises | 创建课程练习目录、题目、答案和说明结构。 | 收藏 |
| Misc | setup-pre-commit | 配置 Husky、lint-staged 和 Prettier 提交前检查。 | 收藏 |
| Personal | edit-article | 重构和润色文章草稿，改善结构、清晰度和连贯性。 | 收藏 |
| Personal | obsidian-vault | 搜索和管理作者本地 Obsidian 笔记库。 | 收藏 |
| Deprecated | design-an-interface | 基于 Design It Twice 生成并比较多个模块/API 接口设计。 | 收藏 |
| Deprecated | qa | 交互式收集 Bug 信息并创建可复现的 GitHub Issues。 | 收藏 |
| Deprecated | request-refactor-plan | 访谈、验证现状并生成小步提交的重构计划。 | 收藏 |
| Deprecated | ubiquitous-language | 从对话中抽取 DDD 统一语言和术语关系。 | 收藏 |
| In Progress | review | 相对固定比较点执行规范和需求双重 Review。 | 收藏 |
| In Progress | writing-fragments | 写作前持续收集原始素材片段。 | 收藏 |
| In Progress | writing-beats | 按叙事节拍逐步写成文章。 | 收藏 |
| In Progress | writing-shape | 将笔记和草稿塑造成可发布文章。 | 收藏 |

> 上表是第三方仓库内容索引，具体状态和安装方式以原项目为准。

## Superpowers 重点技能

| 阶段 | 技能 | 说明 | 标记 |
| --- | --- | --- | --- |
| 设计 | brainstorming | 新功能、新组件和行为变更前梳理需求、约束与方案。 | 收藏 |
| 调试 | systematic-debugging | 通过证据、可证伪假设和最小测试定位根因。 | 收藏 |
| 实现 | test-driven-development | 在生产代码前建立失败测试，并执行 red、green、refactor。 | 收藏 |
| 并行 | dispatching-parallel-agents | 将互不依赖的问题域分派给多个 Agent 并行处理。 | 收藏 |
| 计划 | writing-plans | 编写可执行、可验证的详细实现计划。 | 收藏 |
| 执行 | executing-plans | 按计划和测试驱动流程逐步实现。 | 收藏 |
| 验证 | verification-before-completion | 完成前运行验证并以实际结果作为依据。 | 收藏 |
| 协作 | subagent-driven-development | 使用子 Agent 执行独立开发任务。 | 收藏 |
| Git | using-git-worktrees | 通过 Git Worktree 建立隔离工作区。 | 收藏 |
| Git | finishing-a-development-branch | 验证、清理并完成开发分支。 | 收藏 |
| 评审 | requesting-code-review | 在合并前请求代码审查。 | 收藏 |
| 评审 | receiving-code-review | 核实并处理代码审查反馈。 | 收藏 |
| 指南 | using-superpowers | 说明技能发现、调用优先级与强制规则。 | 收藏 |
| 扩展 | writing-skills | 创建和维护自定义 Skills。 | 收藏 |
