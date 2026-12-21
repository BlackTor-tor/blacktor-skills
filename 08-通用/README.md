# 通用 Skills

本目录收录 Skill 发现、浏览器、搜索、聊天记录归档、通用工程能力、记忆系统和长任务管理工具。

## 通用能力

| 名称 | 类型/平台 | 说明 | 标记 | 来源或链接 |
| --- | --- | --- | --- | --- |
| find-skills | Skill 发现 | 帮助 Agent 查找和安装适合当前任务的 Skills。 | 收藏 | [GitHub](https://github.com/vercel-labs/skills) |
| agent-skills | 工程 Skills | 用 `/spec`、`/plan`、`/build`、`/test`、`/review`、`/code-simplify`、`/ship` 覆盖开发生命周期。 | 收藏 | [GitHub](https://github.com/addyosmani/agent-skills) |
| MinMax Skills | 多端开发 Skills | 提供前端、全栈、Android、iOS 和着色器的结构化工程指导。 | 收藏 | [GitHub](https://github.com/MiniMax-AI/skills) |
| codex-skills | Codex Skills | 面向 Codex 的通用 Skills 集合。 | 收藏 | [GitHub](https://github.com/am-will/codex-skills) |
| microwind/ai-skills | 编程知识与工具 Skills | 完整收录 201 个技能，覆盖 19 个分类。附全部技能索引、来源快照与安装脚本。 | 第三方收录 | [本仓库收录](./third-party/microwind-ai-skills/) · [GitHub](https://github.com/microwind/ai-skills) |
| Claude-to-IM-skill | 消息渠道集成 | 将 Claude/Codex 等 Agent 与飞书、Telegram 等渠道连接。 | 收藏 | [GitHub](https://github.com/op7418/Claude-to-IM-skill) |
| decryptor | 微信聊天记录归档 | 将微信会话整理为可搜索的 Markdown 文档，并归档图片和文件。 | 收藏 | 第三方本地副本，原作者、许可证和公开链接待确认 |
| web-access | 浏览器 Skill | 为 Agent 提供浏览器访问能力，安装前需要按本机架构适配。 | 收藏 | [GitHub](https://github.com/eze-is/web-access) |
| AnySearch | 搜索 Skill | 为 Agent 增加统一搜索能力。 | 收藏 | [安装说明](https://anysearch.com/install/skill-install.md) |
| migrate-codex-user-data-windows | Codex / Windows | 安全迁移 Codex 持久用户数据到本地 NTFS 卷，保留验证与回滚路径。 | 原创 | [Skill](./codex/migrate-codex-user-data-windows/) |
| create-agent-skill | Agent Skills / Codex / Claude Code | 按 Agent Skills 开放规范和 Claude、Codex 官方最佳实践创建、改进和校验 Skills，附标准 YAML 校验脚本与评估流程。 | 原创 | [Skill](./codex/create-agent-skill/) |

`find-skills` 安装示例：

```bash
npx skills add https://github.com/vercel-labs/skills --skill find-skills
```

`web-access` 使用前通常需要安装最新版 Chrome，并在 `chrome://inspect/#remote-debugging` 中允许远程调试。

## 记忆与长任务

| 名称 | 定位 | 说明 | 标记 | 链接 |
| --- | --- | --- | --- | --- |
| OpenViking | 上下文数据库 | 用文件系统范式统一管理 Agent 的记忆、资源和 Skills。 | 收藏 | [GitHub](https://github.com/volcengine/OpenViking) |
| memU | 主动记忆框架 | 面向持续在线 Agent 的长期记忆与意图理解。 | 收藏 | [GitHub](https://github.com/NevaMind-AI/memU) |
| MemOS | AI 内存操作系统 | 支持跨任务记忆、技能复用和演进。 | 收藏 | [GitHub](https://github.com/MemTensor/MemOS) |
| memory-lancedb-pro | OpenClaw 记忆插件 | 自动捕获、衰减和召回长期记忆，强调结构化记忆规则。 | 收藏 | [GitHub](https://github.com/CortexReach/memory-lancedb-pro) |
| Beads | 任务/计划记忆 | 使用依赖图、Issue 和审计日志管理长时程 Agent 任务。 | 收藏 | [GitHub](https://github.com/gastownhall/beads) |
| OpenWolf | Claude Code 项目记忆 | 通过 Hooks 提供项目智能、令牌跟踪和后台执行能力。 | 收藏 | [GitHub](https://github.com/cytostack/openwolf) |
| claude-mem | Claude Code 记忆 | 自动捕获工具观察并生成可供未来会话使用的语义摘要。 | 收藏 | [GitHub](https://github.com/thedotmack/claude-mem) |
| Graphiti | 时序知识图 | 跟踪事实随时间的变化、来源和历史查询。 | 收藏 | [GitHub](https://github.com/getzep/graphiti) |
| Letta | 有状态 Agent 平台 | 构建能够长期学习和改进的有状态 Agent。 | 收藏 | [GitHub](https://github.com/letta-ai/letta) |
| PDF2Skills | Skill 生成工具 | 将方法论、手册、报告、教材和技术规范等 PDF 转换为 Skills。 | 收藏 | [使用说明](https://pdf2skills.memect.cn/quick-start) |

> 记忆类项目通常涉及本地数据、凭据、数据库和后台进程，使用前应重点检查数据边界与权限。
