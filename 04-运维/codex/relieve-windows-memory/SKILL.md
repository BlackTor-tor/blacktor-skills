---
name: relieve-windows-memory
description: "Monitors Windows RAM and system commit headroom and safely trims idle working sets. Use when this PC reports 内存不足、自动清理内存、提交余量不足、Cage 安装 Debian 需要 3 GiB, or to audit, enable or stop this low-memory task. Excludes disk cleanup, GPU VRAM, server tuning, and deleting agent memories."
---

# Windows 低内存回收

分别报告 Windows 可用物理内存和系统提交余量。仅回收当前用户会话中空闲应用的工作集。禁止结束进程、关闭窗口、休眠标签页、清空系统缓存、重启、调整分页文件或调用其他清理器的全量模式。

## 工作流程

在本技能实体目录执行以下命令。使用本机 Windows 64 位 Python 3.10+，同目录须有 pythonw.exe 才能启用静默任务。若缺少依赖，用同一解释器运行 `python -m pip install psutil==7.2.2`。使用 Magpie 时从本技能 SKILL.md 所在目录运行，若只看到调用存根，先按其指向进入实体目录。

1. 运行 `python -I -B scripts/memory.py status`。读取 before 和 top_private_mib。用户只问原因或状态时停止于只读检查。若询问自动任务，再运行 `python -I -B scripts/task.py status`。
2. 单次清理先运行 `python -I -B scripts/memory.py clean --dry-run`。确认 targets 是符合范围的应用，再执行一次 `python -I -B scripts/memory.py clean --apply`。手动 clean 不受压力门槛和冷却限制，禁止循环重试。
3. 用户要求内存不足时自动回收时，先检查 task.py status 和本机已有的类似任务，避免重复注册。仅从稳定安装目录运行 `python -I -B scripts/task.py install --apply`。运行 `python -I -B scripts/task.py test --apply`，等本轮结束再查 status，核对注册路径、下次执行时间、result 为 0 以及 last_check 更新时间。注册不等于执行。
4. 对照 before、after 和最新 status。报告可用物理内存与提交余量的前后值、回收进程数、剩余压力、任务状态。对 Cage 只判断本次采样是否达到 3072 MiB，安装进度另查 Cage 当前任务，切勿从内存合格推断安装成功。

## 自动模式与控制

- 计划任务以当前用户普通权限在登录期间每 2 分钟通过 pythonw 执行 `scripts/memory.py auto --apply`。不启动模型。两次采样间隔 6 秒，同一指标连续偏低才处理。提交余量低于 3072 MiB 或物理可用低于总量 10%（阈值限制在 1024–4096 MiB）算低。清理尝试后冷却 30 分钟，包括手动清理。
- 只考虑启动至少 5 分钟、工作集至少 128 MiB 的白名单进程。过滤前台应用家族、CPU 活跃和读写繁忙进程；单轮最多 8 个，候选工作集合计上限 2048 MiB。虚拟机、编译器、开发工具和系统进程不在白名单。
- 用户要求暂停、恢复或卸载时，分别运行 `python -I -B scripts/task.py disable --apply`、`python -I -B scripts/task.py enable --apply`、`python -I -B scripts/task.py uninstall --apply`，随后复查 status。迁移技能或 Python 前先卸载旧任务。
- 本地记录在 `%LOCALAPPDATA%/RelieveWindowsMemory/`。watch.json 是最近一次自动检查，last.json 是最近回收尝试，events.jsonl 仅记录聚合指标，超过 128 KiB 后保留一份旧日志。

## Gotchas

- 提交余量等于系统提交上限减去已提交量。回收工作集主要释放物理内存，页面可按需换回。提交余量变化可能来自其他程序，不能把各进程工作集相加当成实际收益。
- 提交余量依然低时停止重复回收。用 `Get-CimInstance Win32_PageFileSetting` 和 `Get-CimInstance Win32_PageFileUsage` 区分保存值和实际分配量。给出占用大的应用名、所差额度以及保存工作后释放额度的建议。不能沿用某次批准，自动丢弃网页或停止应用。
- healthy、transient、cooldown、busy、no_safe_session 和 no_eligible_process 都可能正常跳过。若 last_check 过期、任务返回非零或解释器变更，先用同一 Python 在前台运行 status 和 `python -I -B scripts/memory.py auto --dry-run`。冲突任务不得强制覆盖。
- 修改脚本后运行 `python -I -B evals/test_memory.py -v`，检查阈值、冷却、进程保护和回收上限，再进行预览和现场验证。
