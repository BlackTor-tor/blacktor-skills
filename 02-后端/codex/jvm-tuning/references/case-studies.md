# 调优案例

按“现象 → 证据 → 根因 → 处理”整理。案例环境多为 JDK 1.6/1.7/8，数字和行为只代表其原始环境；应用到目标 JDK 时重新确认参数和实现差异（见「版本差异」参考）。

## 目录

- 原书第 5 章案例
- Eclipse 启动速度调优
- 网络文章案例
- 同一程序的收集器对比实验

## 原书第 5 章案例

### 大堆导致长停顿（在线文档网站）

- 现象：从 1.5GB 小堆改为 64 位 JDK、12GB 堆后，网站不定期长时间无响应。
- 证据：GC 日志显示一次 Full GC 停顿约 14 秒；访问时会把大文档序列化后加载进内存，大量大对象进入老年代。
- 根因：大堆的前提是 Full GC 频率可控、对象朝生夕灭；这里大量对象长期存活，堆越大单次 Full GC 越慢。
- 处理：改为同一台机器上多个 32 位小堆实例组成逻辑集群并用 CMS。原书同时提醒 64 位 JDK 当时的额外开销和单实例大堆的风险。
- 现代参照：用 G1 或 ZGC 处理大堆停顿，但长期存活的大对象仍应移出堆或分批加载。

### 集群间同步导致堆溢出

- 现象：使用 JBossCache 跨节点共享数据，频繁写入时内存溢出。
- 证据：堆转储中有大量 JGroups `NAKACK` 等内部对象。
- 根因：高频的跨节点写操作使重传缓冲来不及清理。
- 处理：避免把频繁写入的数据放入需要全集群同步的缓存。

### 堆外内存溢出

- 现象：堆很空、GC 不频繁，进程却抛 OOM，`HeapDumpOnOutOfMemoryError` 不产生转储。
- 根因：程序大量使用 NIO 直接内存；包装对象不可达后由 Cleaner 释放，但回收时机受相关 GC 与引用处理影响；`-XX:+DisableExplicitGC` 又让补救性的 `System.gc()` 失效。
- 原书列出的堆外区域及报错：直接内存（`Direct buffer memory`）、线程栈（StackOverflowError / `unable to create new native thread`）、Socket 缓冲区（`Too many open files`）、JNI、虚拟机自身。

### 外部命令导致系统 CPU 高

- 现象：系统 CPU 高，但应用自身占用不高；Dtrace 显示大量 fork 调用。
- 根因：每次请求用 `Runtime.exec` 调用外部 shell 脚本，每次都 fork 新进程。
- 处理：改用 Java API 实现同样功能。

### 异步调用堆积导致进程崩溃

- 现象：进程崩溃前日志大量 `Connection reset`。
- 根因：异步调用一个很慢的外部服务，等待中的线程和 Socket 越积越多。
- 处理：改用消息队列等异步机制，并给外部调用设超时和上限。

### 数据结构不当导致 Minor GC 变慢

- 现象：载入大量 `HashMap<Long,Long>` 数据期间 Minor GC 停顿明显变长。
- 根因：复制算法的成本与存活对象数成正比；`HashMap<Long,Long>` 每项约 88 字节中有效数据只有 16 字节（约 18%，未计压缩指针）。
- 处理：治标可让对象跳过 Survivor 直接晋升；治本是换成原生类型集合等更紧凑的结构。

### 内存被换出导致停顿

- 现象：GC 日志中 `real` 远大于 `user+sys`，GC 准备阶段特别慢。
- 根因：桌面程序最小化后工作集被换到页面文件，GC 时要先换回内存。
- 处理：Windows GUI 程序加 `-Dsun.awt.keepWorkingSetOnMinimize=true`；服务器上要避免 swap。

## Eclipse 启动速度调优（原书 5.3）

按顺序每次只改一处并测数据，是“一次只改一处”的范例：

| 步骤 | 改动 | 效果 |
| --- | --- | --- |
| 1 | 升级 JDK 1.6u21 后出现永久代溢出 | 用 VisualVM 查看实际 JVM 参数，发现 Eclipse launcher 因厂商名由 Sun 改为 Oracle，不再传递 `MaxPermSize`，退回默认 64MB；显式设置后解决 |
| 2 | `-Xverify:none` 关闭字节码验证 | 类加载时间缩短，启动从约 15 秒降到约 12 秒 |
| 3 | `-Xms` 等于 `-Xmx`、`PermSize` 等于 `MaxPermSize`，用 `-Xmn` 放大过小的新生代 | 消除堆和永久代扩容引起的 Full GC |
| 4 | 用 `jstat -gccause` 找到显式 `System.gc()` 后加 `-XX:+DisableExplicitGC` | 去掉显式 Full GC |
| 5 | 改用 ParNew + CMS | 老年代停顿从约 725ms 降到 36ms；GC 总耗时从 4.149 秒降到 417 毫秒；启动降到 7 秒多 |

现代参照：`PermSize` 改为 `MetaspaceSize`（JDK 8）；`-Xverify:none` 在 JDK 13 起弃用（需验证）；CMS 改用 G1。

## 网络文章案例

### CPU 100%：线程池队列堆积（牛客）

- 证据链：`top -H` 找到高 CPU 线程 → 转十六进制对照 `jstack`，是 GC 线程 → `jstat -gc` 显示 YoungGC 19 次、Full GC 7000 多次且仍在增加，并抛 OOM → `jmap -histo | head -20` 显示约 60 万个业务对象和 60 万个 `ScheduledFutureTask`。
- 根因：线程池最大线程 50，批量任务 100，任务持续进入阻塞队列，被线程池持有无法回收。
- 处理：增加线程或减少批量任务；更稳妥的是使用有界队列加拒绝策略。

### 元空间阈值导致启动期 Full GC（JavaTutorial）

- 现象：JDK 8 服务启动阶段连续多次 Full GC。
- 根因：`MetaspaceSize` 默认约 21MB，启动加载大量类时反复触达阈值。
- 处理：`-XX:MetaspaceSize=256m` 后消失，同时设置 `MaxMetaspaceSize` 上限。

### 其余参数调优案例（JavaTutorial，8 个）

| 现象 | 根因 | 处理 |
| --- | --- | --- |
| 加大堆（2G→16G）后单次 Full GC 数十秒 | Parallel 收集大堆 | 改用并发收集器并设置合理 `MaxGCPauseMillis` |
| CPU 600%、GC 累计 482 秒 | 一次导出加载 5 万个对象（约 280 字节/个），重复点击 | 导出按钮防重复、分页 |
| 老年代快速增长 | Survivor 过小，约 10% 对象提前晋升 | 调大 Survivor 后晋升降到几百 KB |
| 内存持续上涨 | 日志异步队列堆积 | 限制队列、降低日志量 |
| 鉴权系统 Full GC | 原文截断，未给出原因 | — |

注意：原文多处参数拼写有误（如 `NewRetio`、`InitialTenuringThreshol`、布尔参数缺 `+`），不要照抄命令。

## 同一程序的收集器对比实验（JavaTutorial）

同一 Producer 程序：

| 配置 | 吞吐量 | 最长停顿 |
| --- | --- | --- |
| 12GB 堆 + CMS | 89.8% | 560ms |
| 12GB 堆 + Parallel | 91.5% | 1,104ms |
| 8GB 堆 + CMS | 66.3% | 1,610ms |

结论：吞吐和停顿此消彼长，堆过小时两者都变差；按业务目标（例如 900ms 停顿上限、每小时处理量下限）选择配置并实测。
