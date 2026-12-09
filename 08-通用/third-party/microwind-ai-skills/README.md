# microwind/ai-skills

本目录收录 201 个技能，覆盖 19 个分类。上游提交 [9713b5c33f30](https://github.com/microwind/ai-skills/commit/9713b5c33f308fdaa3a2ac468d200a3e87265111) 的全部 668 个文件保存在 [upstream](./upstream/)。[查看完整技能清单](./CATALOG.md)

## 安装

在本目录使用 Python 3.9 或更高版本运行以下命令。默认安装到 `~/.agents/skills/`，可用 `--dest` 指定其他目录。

```powershell
python -X utf8 scripts/install.py
python -X utf8 scripts/install.py --verify
```

安装版统一使用 `microwind-` 前缀，补齐 `data-pipeline` 和 `memento-pattern` 的技能元数据，并调整跨技能链接。安装器依据 [manifest.json](./manifest.json) 校验快照和安装文件。

## 来源与已知问题

上游 FAQ 声明使用 MIT 许可证。该提交没有单独的 LICENSE 文件，快照保留上游的许可与署名信息。[上游 FAQ](./upstream/FAQ.md)

上游包含 102 个 Python 文件。以下 7 个文件在语法检查中报错，源码按原提交保留。

| 脚本 | 行号 |
| --- | --- |
| [code-quality/code-review/scripts/check_security.py](./upstream/code-quality/code-review/scripts/check_security.py) | 14 |
| [design-patterns/chain-of-responsibility-pattern/scripts/analyze_chain_of_responsibility.py](./upstream/design-patterns/chain-of-responsibility-pattern/scripts/analyze_chain_of_responsibility.py) | 107 |
| [design-patterns/interpreter-pattern/scripts/analyze_interpreter.py](./upstream/design-patterns/interpreter-pattern/scripts/analyze_interpreter.py) | 115 |
| [design-patterns/mediator-pattern/scripts/analyze_mediator.py](./upstream/design-patterns/mediator-pattern/scripts/analyze_mediator.py) | 107 |
| [design-patterns/strategy-pattern/scripts/analyze_strategy.py](./upstream/design-patterns/strategy-pattern/scripts/analyze_strategy.py) | 103 |
| [design-patterns/template-method-pattern/scripts/analyze_template_method.py](./upstream/design-patterns/template-method-pattern/scripts/analyze_template_method.py) | 103 |
| [tools/security-scanner/scripts/scan_security.py](./upstream/tools/security-scanner/scripts/scan_security.py) | 19 |
