# 诊断工具与命令

## 目录

- 先确认目标进程与版本
- jstat：GC 与类加载统计
- jcmd / jinfo：参数与内部状态
- jstack：线程快照
- 堆：直方图与转储
- CPU 飙高排查
- 死锁与假死
- 图形化与动态追踪工具
- 对生产的影响

## 先确认目标进程与版本

- `jps -l` 列出 Java 进程主类，`jps -v` 只显示显式传入的参数；未显式设置的实际值用 `jcmd <pid> VM.flags` 或 `jinfo -flag <名称> <pid>`。
- 诊断命令要和目标 JVM 同版本、同用户运行，否则常见 `Unable to open socket file` 或 attach 失败。容器内进程要在容器里执行，或用 `nsenter` 进入其命名空间。
- JDK 9+ 已移除 `jmap -heap`、`jhat`；对照写法见 「版本差异」参考。

## jstat：GC 与类加载统计

格式：`jstat -<选项> <pid> [间隔毫秒] [次数]`，加 `-t` 输出运行时间戳。

| 选项 | 用途 |
| --- | --- |
| `-gcutil` | 各区使用百分比与 GC 次数、耗时，最常用 |
| `-gc` | 各区容量与已用（KB） |
| `-gccause` | 在 `-gcutil` 基础上加 LGCC（上次 GC 原因）、GCC（当前 GC 原因） |
| `-gccapacity`、`-gcnew`、`-gcold`、`-gcmetacapacity` | 分代容量细节（JDK 8+ 用 metacapacity，旧书的 `-gcpermcapacity` 已不适用） |
| `-class` | Loaded/Bytes/Unloaded（已卸载数量）/Time |
| `-compiler`、`-printcompilation` | JIT 编译统计、最近编译的方法 |

字段：S0/S1 两个 Survivor，E Eden，O 老年代，M 元空间，CCS 压缩类空间，YGC/YGCT 年轻代 GC 次数/总耗时（秒），FGC/FGCT Full GC 次数/耗时，GCT 总耗时；`-gc` 中带 C 的是容量、带 U 的是已用，MC/MU 在 JDK 8+ 指元空间。`jstat -gc` 的 OC/OU 等容量字段以 kB 输出，而 `VM.flags` 中的 `MaxHeapSize` 以字节表示，比较前先统一单位。

判读：

- FGC 持续增长且每次之后 O 不回落 → 存活对象过多或泄漏，按 「内存与 OOM」参考 查。
- `-t` 输出中 GCT 增长接近运行时间增长 → GC 开销过大，最终可能 `GC overhead limit exceeded`。
- YGC 很频繁但每次耗时短 → 年轻代偏小或分配速率高。

## jcmd / jinfo：参数与内部状态

```bash
jcmd <pid> help                 # 列出可用命令
jcmd <pid> VM.version
jcmd <pid> VM.flags             # 实际生效的参数
jcmd <pid> VM.command_line
jcmd <pid> GC.heap_info
jcmd <pid> GC.class_histogram -all   # 不主动请求 Full GC；仍会遍历堆
jcmd <pid> Thread.print         # 等价 jstack
jcmd <pid> VM.native_memory summary   # 需启动时 -XX:NativeMemoryTracking=summary
jcmd <pid> JFR.start duration=60s filename=/tmp/rec.jfr
```

`jinfo -flags <pid>` 打印参数；`jinfo -flag +<名称> <pid>` 只能修改标记为 manageable 的参数（用 `java -XX:+PrintFlagsFinal -version | grep manageable` 查）。

## jstack：线程快照

- `jstack <pid>`（当前 JDK 先用 `jstack -h` 确认选项。部分旧版支持 `-m` 混合显示本地栈帧、`-F` 强制；不要假设这些选项在较新 JDK 仍存在）。
- 每个线程头中的 `nid=0x...` 是操作系统线程 ID 的十六进制，用于和 `top -H` 对应。
- 线程状态：RUNNABLE（含在 IO 上阻塞的本地方法）、BLOCKED（等 monitor）、WAITING（`wait()`/`join()`/`park()` 无超时）、TIMED_WAITING（带超时的 sleep/wait/park）。`wait()` 会释放对象监视器，`sleep()` 和 `park()` 不释放已持有的锁。
- 单次快照不能说明问题，间隔几秒取 2–3 次，看哪些线程始终停在同一处。

## 堆：直方图与转储

- 直方图：`jcmd <pid> GC.class_histogram -all` 可避免主动请求 Full GC，但属于高影响全堆遍历；默认命令可能请求 Full GC。`jmap -histo:live` 会先触发一次 Full GC。Shell 管道中的 `head` 仅截短打印输出，不会减少 JVM 端的遍历。数组类型名：`[B` byte[]、`[C` char[]、`[I` int[]、`[Ljava.lang.Object;` Object[]。
- 转储：`jcmd <pid> GC.heap_dump /path/x.hprof` 或 `jmap -dump:live,format=b,file=/path/x.hprof <pid>`，期间进程暂停。分析步骤见 「内存与 OOM」参考。
- OQL（MAT）：`SELECT * FROM INSTANCEOF java.lang.ref.Reference`、`SELECT toString(s), s.@retainedHeapSize FROM java.lang.String s`。不要使用旧示例中的 `String.count`，JDK 8/17 已无该字段；查询在实际 MAT 版本和转储上验证。

## CPU 飙高排查

1. `top` 找到 CPU 高的 Java 进程 PID。
2. `top -Hp <pid>`（或在 top 中按 `H`）找到 CPU 高的线程 TID。
3. `printf '%x\n' <tid>` 转十六进制。
4. `jstack <pid> | grep -A 30 'nid=0x<十六进制>'` 看该线程堆栈；间隔几秒重复两次，确认停在同一段代码。
5. 判断：
   - 热点为 `GC Thread`、`G1 Conc` 等 GC 工作线程 → 优先怀疑 GC 开销，用 GC 日志和 `jstat` 的耗时增量确认。`VM Thread` 还执行线程转储等非 GC 操作，需结合 safepoint/VM 操作记录判断，不能仅凭线程名归因 GC（资料案例中 Full GC 7000 多次后 OOM，根因是线程池队列堆积 60 万个任务）。
   - 业务线程停在循环、正则、序列化 → 代码热点，用 JFR 或 async-profiler 采样确认。
   - 系统 CPU（sy）高而应用代码不热 → 频繁 fork（`Runtime.exec`）、锁竞争导致的上下文切换、内存换页。

Windows 上无 `top -H`，可用 Process Explorer 查看线程，或直接用 JFR 采样。

## 死锁与假死

- `jstack` 输出末尾会给出 `Found one Java-level deadlock`，列出互相等待的线程和锁。JConsole/VisualVM 的线程页有“检测死锁”按钮。
- 用 `Integer.valueOf` 缓存对象、字符串常量做锁，可能与无关代码共享同一把锁而意外死锁。
- 假死（不响应、日志不输出）：先取线程快照看是否全部阻塞在同一资源（连接池、锁、外部调用）；再看 jstat 是否持续 Full GC。`HeapDumpOnOutOfMemoryError` 只在 OOM 时触发，没有 OOM 的假死要手动取转储。

## 图形化与动态追踪工具

| 工具 | 用途 | 注意 |
| --- | --- | --- |
| JConsole | 内存、线程、MBean 实时查看 | 随 JDK 提供 |
| VisualVM | 监控、线程、堆转储浏览、抽样器 | JDK 9 起需单独下载（visualvm.github.io）；Profiler 开销大，不宜在生产使用 |
| JFR + JDK Mission Control | 低开销持续记录 CPU 采样、分配、锁、GC、IO | 生产首选；JDK 11+ 与 8u262+ OpenJDK 可用 |
| MAT | 堆转储分析 | 转储大时调大 MAT 自身的 `-Xmx` |
| BTrace / Arthas | 不重启注入观察代码 | 对生产有侵入，执行前征得同意 |
| GCViewer / GCeasy | GC 日志汇总 | GCeasy 为在线服务，上传前确认日志不含敏感信息 |

远程 JMX：`-Dcom.sun.management.jmxremote.port=...`；`authenticate=false`、`ssl=false` 让任何人都能连接并执行操作，只能用于隔离网络中的测试。

## 对生产的影响

| 操作 | 影响 |
| --- | --- |
| `jstat`、`jcmd VM.flags`、`jstack` | 很小（jstack 有短暂安全点停顿） |
| 默认 `jcmd GC.class_histogram`、`jmap -histo:live` | 高影响；会请求 Full GC 并遍历堆 |
| `jcmd GC.class_histogram -all` | 不主动请求 Full GC，但仍遍历堆并可能明显拖慢目标 |
| 堆转储 | 进程暂停，时长与堆已用大小相关；需足够磁盘空间 |
| NMT | 约 5%–10% 开销（需验证），需重启开启 |
| VisualVM Profiler、BTrace | 明显开销或修改字节码 |

原书第 4 章的工具截图：在 原图索引 中查“第4章”。
