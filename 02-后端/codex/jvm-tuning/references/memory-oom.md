# 内存区域与 OOM 排查

## 目录

- 先看异常消息
- 各类 OOM 的原因、证据与处理
- StackOverflowError
- 内存缓慢上涨（堆、元空间、堆外）
- 容器被 OOM kill
- 堆转储分析步骤
- 运行时数据区速查

## 先看异常消息

`OutOfMemoryError` 的消息决定排查方向，先拿到完整的第一行：

| 消息 | 出事区域 | 跳到 |
| --- | --- | --- |
| `Java heap space` | 堆 | 堆溢出 |
| `GC overhead limit exceeded` | 堆（GC 时间过长而回收极少） | 堆溢出 |
| `Metaspace` | 元空间（JDK 8+） | 元空间溢出 |
| `PermGen space` | 永久代（JDK 7 及以前） | 元空间溢出（原理相同） |
| `Compressed class space` | 压缩类空间 | 元空间溢出 |
| `Direct buffer memory` | 直接内存 | 直接内存溢出 |
| `unable to create new native thread` / `unable to create native thread` | 本地内存或系统线程数上限 | 线程过多 |
| `Requested array size exceeds VM limit` | 数组长度超过 VM 上限（不一定大于堆） | 检查数组/集合扩容代码 |
| 没有 Java 异常，进程直接消失；dmesg 有 `Killed process` | 操作系统或容器 OOM killer | 容器被 OOM kill |

## 各类 OOM 的原因、证据与处理

### 堆溢出

1. 确认已开启 `-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=<目录>`（目录下生成 `java_pid<pid>.hprof`）。没开就先开，复现后再分析。
2. 用 MAT 打开转储，按“堆转储分析步骤”找出占用最大的对象及其到 GC Roots 的引用链。
3. 分清两种情况：
   - **泄漏**：对象已不再使用却被持有（静态集合、缓存无上限、监听器/连接未释放、线程池队列堆积）。修代码，加大堆只会推迟 OOM。
   - **容量不足**：对象确实都在用。调大 `-Xmx`，或缩短对象生命周期、分批处理、换更省内存的数据结构（`HashMap<Long,Long>` 的有效数据占比只有约 18%）。
4. `GC overhead limit exceeded` 表示 GC 时间占比极高而回收极少，jstat 上表现为 FGC 激增、老年代 OU≈OC 不回落，按堆溢出处理。

### 元空间溢出（Metaspace / PermGen）

- 常见原因：CGLib/动态代理、反射生成的类、Groovy 等动态语言、JSP、OSGi、热部署后旧类加载器未释放。
- 证据：`jcmd <pid> VM.classloader_stats` 或 `jstat -class <pid>` 看已加载类数是否持续增长；JDK 9+ 用 `-Xlog:class+load=info`，JDK 8 用 `-XX:+TraceClassLoading`。
- 类要被卸载，需同时满足：该类所有实例已回收、加载它的类加载器已回收、对应的 `Class` 对象无引用。所以排查的重点是谁持有了类加载器。
- 处理：修动态类生成的缓存（例如代理类按需复用）；设置 `-XX:MaxMetaspaceSize` 上限，避免吃满物理内存。
- 启动阶段多次 Full GC、日志原因为 `Metadata GC Threshold`：调大 `-XX:MetaspaceSize`（它是触发阈值，不是初始容量，默认约 21MB），资料中的实战设为 256m 后消失。

### 直接内存溢出

- 特征：堆还很空，GC 不频繁，转储很小或根本不产生；程序用到 NIO、Netty。
- HotSpot 未显式设置 `-XX:MaxDirectMemorySize` 时，NIO 直接缓冲区的默认上限取 JVM 最大堆容量（通常对应 `-Xmx`），超限可由 `Bits.reserveMemory` 抛出 OOM。这不限制全部堆外内存；Netty 的分配路径、JNI 和第三方库需分别核对。
- 直接内存在 `DirectByteBuffer` 被 GC 判定不可达后经 Cleaner 释放，不要求一定发生 Full GC。`-XX:+DisableExplicitGC` 会抑制 `Bits.reserveMemory` 中补救性的 `System.gc()`，可能延迟回收并导致 OOM。
- 处理：设合理上限；检查 Netty 等池化缓冲是否释放；排查期间去掉 `DisableExplicitGC` 或改用 `-XX:+ExplicitGCInvokesConcurrent`（G1/CMS，需验证）。
- 已开启 NMT 时用 `jcmd <pid> VM.native_memory summary`；需要比较趋势时先 `VM.native_memory baseline`，再 `VM.native_memory summary.diff`。未开启时需以 `-XX:NativeMemoryTracking=summary` 重启；评估重启及采集开销，并在已有授权范围内执行。

### 线程过多（unable to create new native thread）

- 每个线程的栈在堆外分配，线程数 × `-Xss` + 堆 + 元空间 + 其他本地内存不能超过进程可用内存；也可能触到系统限制（`ulimit -u`、`/proc/sys/kernel/threads-max`、容器 pids 限制）。
- 证据：`jstack` 统计线程数和线程名前缀，找出谁在不断创建线程（无界线程池、每请求一线程）。
- 处理：先限制线程数（有界线程池）；不能减少时才调小 `-Xss` 或 `-Xmx` 换取线程数。

## StackOverflowError

先查代码：无终止条件的递归、过深的调用链、对象的 `toString`/`equals`/`hashCode` 互相调用。确实需要深递归时再按平台线程的 `-Xss` 调整并复测；可用栈还受平台最小值、保护页等影响，JDK 21 虚拟线程的栈不按每线程固定 `-Xss` 估算。

## 内存缓慢上涨

先分清是哪一层在涨：

| 观察 | 命令 | 说明 |
| --- | --- | --- |
| 堆使用 | `jstat -gcutil <pid> 5000` | Full GC 后基线上升提示存活集增长，需区分业务容量增长与泄漏 |
| 元空间 | `jstat -gc` 的 MC/MU，或 `jcmd <pid> GC.heap_info` | MU 持续涨时查类加载/卸载及类加载器持有者，不能仅凭上涨判泄漏 |
| 进程 RSS | `top`、`ps -o rss` | 同时比较堆 used、committed 与页面驻留；RSS 上涨也可能来自堆扩展或逐步触页。无法由堆解释的增长再查直接内存、线程栈、JNI、glibc 内存碎片 |
| 本地内存分项 | `jcmd <pid> VM.native_memory summary`（需 NMT） | 看 Thread、Internal、Class、Other 等哪项在涨 |

堆泄漏的确认方法：先看低影响指标；在能接受影响时，间隔一段时间取两次 `jcmd <pid> GC.class_histogram -all` 或 `jmap -histo`，对比实例数持续增长的类。类直方图仍会遍历整个堆；默认 `jcmd GC.class_histogram` 可能请求 Full GC，`jmap -histo:live` 也会先做 Full GC。

## 容器被 OOM kill

- 现象：Pod 状态为 `OOMKilled`，通常伴随退出码 137；只有退出码 137 时仍需确认收到 SIGKILL 的原因。
- 常见原因是容器总内存超过 cgroup 限制，也可能涉及节点级 OOM；结合事件确认。堆尚未用满不能排除这两类情况。
- 预算：容器限制 ≥ 堆 + 元空间上限 + 直接内存上限 + 线程数 × 栈大小 + Code Cache（默认约 240MB 级别，需验证）+ GC 自身数据结构 + 其他本地内存。
- 做法：结合 cgroup 内存事件、Pod 事件/节点记录及进程 RSS 确认超限；把 `-Xmx`、元空间、直接内存、线程栈、Code Cache 与其他本地分配一起纳入预算并留余量。NMT 可作为 JVM 已跟踪分配的线索，但并非完整 RSS 账本，且不覆盖所有 JNI/第三方本地分配。Linux 上的容器感知（`UseContainerSupport`）JDK 8u191+/10+ 默认开启，无需再写。

## 堆转储分析步骤（MAT）

1. 获取转储：OOM 自动转储；或在确认可以暂停进程后执行 `jcmd <pid> GC.heap_dump /path/x.hprof` / `jmap -dump:live,format=b,file=x.hprof <pid>`。转储期间进程停顿，文件约等于堆已用大小，注意磁盘空间。
2. 先看 Leak Suspects 报告。
3. Dominator Tree：按 Retained Heap 排序，找出持有最多内存的对象。
4. 对可疑对象执行 Path to GC Roots（排除弱/软引用），找到持有链和对应代码。
5. 需要统计时用 OQL，例如 `SELECT * FROM INSTANCEOF java.lang.String`；字段查询依赖 JDK 的对象布局，不能把旧版 `String.count` 字段查询直接用于 JDK 8/17。

无法接受暂停时，继续使用现有 GC 日志、jstat 和内存监控定位；不要用全堆直方图冒充无暂停替代。能接受遍历但不便保存完整转储时，才考虑直方图。

## 运行时数据区速查

| 区域 | 线程私有 | 可能的错误 | 相关参数 |
| --- | --- | --- | --- |
| 程序计数器 | 是 | 无 | — |
| 虚拟机栈 / 本地方法栈 | 是 | StackOverflowError、OOM | `-Xss` |
| 堆 | 否 | OOM: Java heap space | `-Xms`、`-Xmx`、`-Xmn`、`NewRatio`、`SurvivorRatio` |
| 方法区（JDK 8+ 元空间，在本地内存） | 否 | OOM: Metaspace | `MetaspaceSize`、`MaxMetaspaceSize` |
| 直接内存 | 否 | OOM: Direct buffer memory | `MaxDirectMemorySize` |

版本差异：JDK 7 把字符串常量池和静态变量移到堆；JDK 8 用元空间取代永久代，`PermSize`/`MaxPermSize` 在 JDK 8 被忽略并告警，在 JDK 17 上直接启动失败（实测）。

原书第 2 章的 OOM 复现代码与示意图：在 原图索引 中查“第2章”。
