---
name: jvm-tuning
description: "Diagnoses and tunes HotSpot JVM problems: OutOfMemoryError (heap, metaspace, direct memory, native threads), frequent Full GC, long GC pauses, high CPU, slow memory growth, container OOM kills, class loading errors, and JIT behavior; chooses a collector and flags for JDK 8/11/17/21 and reviews JAVA_OPTS. Use when the user shares GC logs, jstat/jstack/jmap/jcmd output, heap dumps, OOM or StackOverflowError traces, or asks for JVM parameters, even without saying JVM. Also covers JVM调优, GC调优, 内存溢出, Full GC频繁, CPU飙高, JVM参数模板. Don't use for non-HotSpot runtimes such as GraalVM native image or Android ART, or for general Java syntax questions."
---

# JVM 调优与排障

先用证据定位问题，再改参数；参数必须在目标 JDK 上验证能启动。网上很多“可直接复制”的模板在新版 JDK 上会让 JVM 起不来（见 `references/version-matrix.md`）。

## 工作流程

```text
- [ ] 1. 确认环境
- [ ] 2. 收集证据
- [ ] 3. 按症状分流并定位根因
- [ ] 4. 先改代码或配置，再改 JVM 参数
- [ ] 5. 每次只改一处，对比前后数据
- [ ] 6. 交付前验证参数
```

### 1. 确认环境

先从已有配置、日志及可访问的目标进程获取下列信息；无法访问时再请用户提供命令结果，不要假设：

- JDK 版本与厂商：`java -version`。JDK 8 与 9+ 的日志参数、工具、默认收集器都不同。
- 实际生效的参数：运行中的进程用 `jcmd <pid> VM.flags` 或 `jinfo -flags <pid>`；未启动时用 `java [参数] -XX:+PrintFlagsFinal -version`，`:=` 表示被显式设置或由 JVM 按环境自动计算的值。
- 收集器：先查进程实际值。Server-class 环境通常在 JDK 8 默认 Parallel、JDK 9+ 默认 G1；容器 CPU/内存配置、VM 类型等自动选择条件可能让 JVM 选择 Serial。
- 运行环境：物理机、虚拟机还是容器；容器的内存与 CPU 限制。
- 业务目标：更看重停顿（延迟）、吞吐还是内存占用。三者不能同时最优。

### 2. 收集证据

优先拿到这些，缺什么就请用户提供：

- GC 日志（JDK 9+ 用 `-Xlog`，JDK 8 用 `-XX:+PrintGCDetails` 等，写法见 `references/version-matrix.md`）。
- `jstat -gcutil <pid> 1000 20` 的连续输出，看 YGC/FGC 次数与耗时、各区占用是否回落。
- OOM 的完整异常消息（第一行就决定排查方向）。
- 线程问题：`jstack <pid>` 或 `jcmd <pid> Thread.print`，连续取 2–3 次。
- 内存问题：先用低影响证据和容器/进程内存指标；只有能接受全堆遍历影响时才取类直方图。`jcmd <pid> GC.class_histogram` 默认可能请求 Full GC；`-all` 可避免主动请求 Full GC，但仍会遍历堆，管道截取输出不会降低目标进程的工作量。

执行可能明显影响生产进程的操作前，说明影响并核实用户授权与目标范围：`jmap -dump`、`jcmd GC.heap_dump`、`jmap -histo:live`（会先做一次 Full GC）、默认模式的 `jcmd GC.class_histogram`、打开 Profiler。开启 NMT 需要重启并带来开销，也要说明其诊断范围。仅提供排查建议时直接写清执行条件；实际执行前才检查授权，已明确授权的同一操作不重复确认。

### 3. 按症状分流

| 症状 | 先读 |
| --- | --- |
| `OutOfMemoryError`（任意消息）、`StackOverflowError`、内存缓慢上涨、容器被 OOM kill | `references/memory-oom.md` |
| Full GC 频繁、单次停顿长、GC 日志解读、选收集器、调分代比例 | `references/gc-collectors.md` |
| 不确定用哪个命令、命令输出字段看不懂、JDK 8 命令在新版不可用 | `references/diagnostic-tools.md` |
| CPU 飙高、线程阻塞、死锁、应用假死 | `references/diagnostic-tools.md` 的 CPU 与线程一节，再按需读 `references/concurrency-locks.md` |
| 想对照真实案例（大堆停顿、堆外内存、Eclipse 启动调优等） | `references/case-studies.md` |
| `ClassNotFoundException`、`NoSuchMethodError`、类加载冲突、元空间被动态类撑满、static 块未执行 | `references/classloading.md` |
| 预热慢、编译阈值、内联、逃逸分析、`PrintCompilation` 输出 | `references/jit-execution.md` |
| volatile、锁优化、Mark Word、synchronized 与 ReentrantLock | `references/concurrency-locks.md` |
| 用户给出一套参数模板要求审查，或要为新服务出参数 | `references/version-matrix.md`，再读 `references/gc-collectors.md` 的参数基线一节 |

参考文件之间用主题名互相提及，对应文件为：「内存与 OOM」→ `references/memory-oom.md`，「GC 与收集器」→ `references/gc-collectors.md`，「诊断工具」→ `references/diagnostic-tools.md`，「调优案例」→ `references/case-studies.md`，「类加载」→ `references/classloading.md`，「JIT 与执行引擎」→ `references/jit-execution.md`，「并发与锁」→ `references/concurrency-locks.md`，「版本差异」→ `references/version-matrix.md`，原图索引 → `references/image-index.md`。

需要看原书或分享中的结构图、流程图、截图时，在 `references/image-index.md` 按章节、图号或关键词找到图片路径再打开。每次只打开当前问题需要的 1–3 张，部分 API 单次请求最多 8 张图。

### 4. 先改代码，再改参数

JVM 参数是最后手段。资料中的多数案例最终靠改代码解决：集合或缓存无界增长、线程池队列堆积、监听器和连接未释放、大查询一次加载过多数据、`Runtime.exec` 频繁 fork。确认泄漏时，给出持有链和要改的代码位置，而不是建议加大堆。

### 5. 一次只改一处

设定可量化目标（例如 P99 停顿、GC 时间占比、Full GC 间隔），每次只改一个参数或一处代码，在相同负载下对比前后的 GC 日志与 jstat 数据。GC 时间占比一般应低于 10%；资料给出的示例目标是堆与老年代使用率不超过 70%、平均停顿不超过 1 秒、Full GC 为 0 或间隔不少于 24 小时，只作起点，按业务调整。

### 6. 交付前验证参数

给出的每条启动参数都要能在目标 JDK 上启动。能运行命令时用 `java <参数> -version` 实测；不能时明确标注“未在目标 JDK 验证”，并按 `references/version-matrix.md` 检查已移除和改名的参数。

## Gotchas

- **网上模板常带已移除参数**：JDK 17 上 `PrintGCDateStamps`、`UseGCLogFileRotation`、`TraceClassLoading`、`PermSize`、`UseConcMarkSweepGC`、`UseParNewGC`、`UseParallelOldGC` 等都会报 `Unrecognized VM option` 并拒绝启动（本机实测）。
- **大小参数不接受小数**：`-Xmn1.5g` 在 JDK 8 和 17 上都启动失败，要写 `-Xmn1536m`。
- **`-Xlog` 只在 JDK 9+ 存在**，JDK 8 上启动失败；JDK 8 必须用旧日志参数。
- **`MetaspaceSize` 不是元空间初始容量**，是触发元数据 GC 的高水位阈值（默认约 21MB）。启动阶段因它反复 Full GC 时调大它；`MaxMetaspaceSize` 默认无上限，生产应设上限。
- **G1 不用 `-Xmn`、`NewRatio` 固定年轻代**，以保留停顿目标的自适应调整；JDK 17 ZGC 不分代，分代 ZGC 自行调整代大小，也不要套用传统年轻代模板。
- **直接内存不在堆里**：堆不满却报 OOM、堆转储很小、用了 NIO/Netty 时查直接内存。未配置 `MaxDirectMemorySize` 时，HotSpot 的 NIO 直接缓冲区上限取最大堆容量，但不限制全部 Netty/JNI 分配。`-XX:+DisableExplicitGC` 会抑制直接缓冲区内存紧张时的补救性 GC。
- **容器内存不能只按 `-Xmx` 算**：还要算元空间、线程栈、直接内存、Code Cache 和 JVM 本地开销。退出码 137 单独只能说明进程收到 SIGKILL；要结合 Pod 的 `OOMKilled` 状态、事件及 cgroup/节点记录确认是否为容器 OOM。NMT 只覆盖 JVM 已跟踪的分配，不能代表完整 RSS，也看不到所有 JNI 或第三方本地分配。
- **CMS 在 JDK 14 移除**，ZGC 在 JDK 15 才正式可用（JDK 11 为实验特性），分代 ZGC 从 JDK 21 起用 `-XX:+ZGenerational`；JDK 17 上加这个参数会启动失败（本机实测）。
- **`jmap -heap`、`jhat` 在 JDK 9 移除**，在线查看堆概况用 `jcmd <pid> GC.heap_info`。`jhsdb jmap --heap --pid <pid>` 附着活动进程时会挂起目标，并可能在分离时导致目标崩溃；只在接受该风险的故障分析中使用，或分析 core dump。堆转储用 MAT 或 VisualVM 分析。
- **偏向锁在 JDK 15 弃用**；`PreBlockSpin`、`UseSpinning` 在 JDK 8 上已不存在（本机实测），原书 JDK 1.6 的自旋参数不要再给。
- **JMX 远程参数 `authenticate=false`、`ssl=false` 允许任何人连接**，只能用于隔离的测试环境。
- **原书（周志明第 2 版）以 JDK 1.6/1.7 为背景**，永久代、CMS 默认阈值（书中 68% 与 92% 两种说法）、Client/Server 编译阈值 1500/10000 等都要按目标 JDK 重新确认。

## 错误处理

- 用户的 JDK 版本未知：先给获取版本的命令；必须先答时，同时给出 JDK 8 和 JDK 17 两套写法并标明。
- 只有一次快照、看不出趋势：要求在相同间隔下再取 2–3 次 jstat 或 jstack。
- 证据指向代码泄漏但用户只想调参：说明加大堆只会推迟 OOM，给出临时参数的同时列出需要排查的持有链。
- 参数无法在目标环境实测：在交付中标出“未验证”，并列出 `references/version-matrix.md` 中对应版本的风险。

## 资料来源

资料来源包括周志明《深入理解Java虚拟机（第2版）》、莫枢《Java Program in Action》分享（原图在 `assets/`，索引见 `references/image-index.md`）、JavaGuide JVM 章节、JavaTutorial 与案例文章。原书和历史案例使用的 JDK 版本较旧；每项结论按参考文件标注的版本边界使用，参数和默认值以目标 JDK 实测为准。工具影响与版本变化另列官方参考链接，见 `references/version-matrix.md`。
