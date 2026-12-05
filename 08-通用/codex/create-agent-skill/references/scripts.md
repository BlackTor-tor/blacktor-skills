# 为技能编写脚本

Agent 在非交互 shell 中运行脚本，只能通过参数、stdin、stdout、stderr 和退出码与脚本交互。

## 必须满足

- **不交互**：不弹 TTY 提示、密码框或确认菜单，否则会一直挂起。输入全部走参数、环境变量或 stdin；缺参数时报错并打印用法。
- **`--help`**：简短写出用途、参数、示例和退出码。Agent 主要靠它了解接口，它的输出也会进入上下文，所以要短。
- **可操作的错误信息**：说明错在哪、期望什么、怎么改，例如 `Field 'signature_date' not found. Available fields: customer_name, order_total, signature_date_signed`。
- **结构化输出**：数据用 JSON、CSV 或 TSV 写到 stdout；进度、警告等诊断信息写到 stderr。
- **有意义的退出码**：不同失败类型用不同退出码，并写进 `--help`。
- **输出大小可预测**：Agent 的工具输出常在 10–30K 字符处被截断。默认只输出摘要或限制条数，提供 `--limit`、`--offset`，或要求用 `--output` 写入文件。

## 推荐

- 幂等：Agent 可能重试，"不存在才创建"比"重复就失败"安全。
- 破坏性或有状态的操作提供 `--dry-run`，并要求显式的 `--confirm` 之类的参数。
- 拒绝含糊的输入，参数尽量用枚举值，不要猜。
- 在脚本里处理可预见的错误（文件不存在、权限不足），不要直接崩溃，把问题丢给 Agent。
- 给常量写注释说明取值理由，不留无法解释的魔法数字。
- 保持单一用途的小 CLI。长期维护的库代码放在项目自己的工具目录，技能只负责调用。

## 依赖

- 优先只用标准库。需要第三方包时在脚本内声明并固定版本：Python 用 PEP 723 内联元数据（`# /// script` 块）配合 `uv run`；Node 用 `npx 包名@版本`。
- 对需要多个依赖或可重复安装的 Node 工具，在脚本目录提供 `package.json` 和锁文件，并说明从技能根运行的安装命令（例如 `npm ci --prefix scripts`）。不要假定用户已全局安装依赖。
- 在 SKILL.md 中写明运行时要求，例如"需要 Node.js 18+"；提供回归测试时，写明运行命令和何时运行。
- 用户在 Windows 上时，优先写 Node 或 Python 脚本，不写 bash；路径要能处理空格和中文等非 ASCII 字符。

## 在 SKILL.md 中引用

列出每个脚本和用途，给出完整命令，写明成功后做什么、失败时怎么办：

```markdown
## 可用脚本

- `scripts/validate.py`：校验配置文件。运行 `python scripts/validate.py config.yaml`；有报错时修复后重跑，直到输出 OK。
```

交付前至少用一次正常输入和一次错误输入运行脚本，确认输出和退出码与 `--help` 一致。
