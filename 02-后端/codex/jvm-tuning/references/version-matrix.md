# JDK 版本差异与参数对照

## 目录

- 如何确认参数
- JDK 17 拒绝启动的旧参数
- 统一日志（-Xlog）对照
- 收集器与特性时间线
- 诊断工具变化
- 默认值对照
- 网络模板常见错误

标注说明：**实测**＝本机 Temurin `1.8.0_492` 与 `17.0.20.1`（Windows x64）上用 `java <参数> -version` 验证；**需验证**＝依据 OpenJDK 变更记录整理，未在本机运行，给用户前在目标 JDK 上确认。默认值随内存、CPU 数和容器环境变化，以目标机器的 `java -XX:+PrintFlagsFinal -version` 为准。

## 如何确认参数

```bash
# 参数能否启动
java <参数> -version
# 某参数在当前 JDK 的默认值或实际值
java -XX:+PrintFlagsFinal -version | grep -E 'UseG1GC|MaxGCPauseMillis'
# 运行中进程的实际参数
jcmd <pid> VM.flags
# JDK 9+ 统一日志的可用标签和选项
java -Xlog:help
```

## JDK 17 拒绝启动的旧参数（实测）

下列参数在 JDK 17 上报 `Unrecognized VM option` 或 `Unrecognized option`，JVM 不会启动；在 JDK 8 上都可用。

| 旧参数 | JDK 9+ 替代写法 |
| --- | --- |
| `-XX:+PrintGCDateStamps`、`-XX:+PrintGCTimeStamps` | `-Xlog` 的 decorators：`time`、`uptime` |
| `-XX:+PrintHeapAtGC` | `-Xlog:gc+heap=debug` |
| `-XX:+PrintTenuringDistribution` | `-Xlog:gc+age=trace` |
| `-XX:+UseGCLogFileRotation`、`-XX:NumberOfGCLogFiles`、`-XX:GCLogFileSize` | `-Xlog:...:filecount=N,filesize=SIZE` |
| `-XX:+TraceClassLoading`、`-XX:+TraceClassUnloading` | `-Xlog:class+load=info`、`-Xlog:class+unload=info` |
| `-XX:PermSize`、`-XX:MaxPermSize` | `-XX:MetaspaceSize`、`-XX:MaxMetaspaceSize`（JDK 8 起已无永久代） |
| `-XX:+UseConcMarkSweepGC`、`-XX:+UseParNewGC`、`-XX:CMSInitiatingOccupancyFraction` | 改用 G1（默认）或 ZGC |
| `-XX:+UseParallelOldGC` | `-XX:+UseParallelGC` |
| `-XX:+UseSplitVerifier`、`-XX:+FailOverToOldVerifier` | 已移除，无替代 |
| `-Xincgc` | 已移除，无替代 |

JDK 17 仍能启动但打印弃用警告（实测）：

| 参数 | JDK 17 提示 |
| --- | --- |
| `-XX:+PrintGCDetails` | `Will use -Xlog:gc* instead.` |
| `-Xloggc:gc.log` | `Will use -Xlog:gc:gc.log instead.` |
| `-XX:+UseBiasedLocking` | `deprecated in version 15.0` |

JDK 8 和 JDK 17 都不认识（实测）：`-XX:PreBlockSpin`、`-XX:+UseSpinning`（原书 JDK 1.6 的自旋参数）。

## 统一日志（-Xlog）对照

JDK 9+ 推荐的生产 GC 日志（写法需验证，以 `java -Xlog:help` 为准）：

```bash
-Xlog:gc*,gc+age=trace,safepoint:file=/data/logs/gc-%p-%t.log:time,uptime,level,tags:filecount=10,filesize=50m
```

JDK 8 的等价写法：

```bash
-XX:+PrintGCDetails -XX:+PrintGCDateStamps -XX:+PrintTenuringDistribution -XX:+PrintGCApplicationStoppedTime
-Xloggc:/data/logs/gc.log -XX:+UseGCLogFileRotation -XX:NumberOfGCLogFiles=10 -XX:GCLogFileSize=50M
```

| JDK 8 | JDK 9+ |
| --- | --- |
| `-XX:+PrintGCDetails` | `-Xlog:gc*` |
| `-Xloggc:file` | `-Xlog:gc:file`（要详细信息写 `gc*`） |
| `-XX:+PrintGCApplicationStoppedTime` | `-Xlog:safepoint` |
| `-XX:+PrintTenuringDistribution` | `-Xlog:gc+age=trace` |
| `-XX:+PrintHeapAtGC` | `-Xlog:gc+heap=debug` |
| `-XX:+TraceClassLoading` | `-Xlog:class+load=info` |

## 收集器与特性时间线（需验证，标注实测者除外）

| 版本 | 变化 |
| --- | --- |
| JDK 7u4 | G1 正式可用（原书另一处写 7u14，两处矛盾） |
| JDK 8 | 永久代移除，改为 Metaspace；默认收集器 Parallel（实测） |
| JDK 8u191 / 10 | Linux 上的容器感知 `UseContainerSupport` 默认开启；Windows 构建没有该参数（实测：JDK 8/17 Windows 均拒绝） |
| JDK 9 | Server-class 环境默认收集器改为 G1（JDK 17 实测）；非 Server-class 环境可能选择 Serial；统一日志 `-Xlog`；`jhat`、`jmap -heap` 移除；VisualVM 不再随 JDK 提供 |
| JDK 11 | ZGC 实验特性；JFR 开源 |
| JDK 14 | CMS 移除 |
| JDK 15 | ZGC、Shenandoah 正式可用；偏向锁弃用 |
| JDK 18 | 偏向锁代码移除；字符串去重扩展到 G1 以外的收集器 |
| JDK 21 | 分代 ZGC：`-XX:+UseZGC -XX:+ZGenerational`（JDK 17 上该参数启动失败，实测） |
| JDK 23 | 分代 ZGC 成为 ZGC 默认模式 |

## 诊断工具变化

| 用途 | JDK 8 | JDK 9+ |
| --- | --- | --- |
| 堆配置与使用 | `jmap -heap <pid>` | 在线进程用 `jcmd <pid> GC.heap_info`；`jhsdb jmap --heap --pid <pid>` 会挂起活动进程且可能导致分离时崩溃，只在接受影响时使用或分析 core dump |
| 类直方图 | `jmap -histo[:live] <pid>` | `jcmd <pid> GC.class_histogram -all` 避免主动 Full GC，但仍全堆遍历；默认命令可能请求 Full GC |
| 堆转储 | `jmap -dump:live,format=b,file=x.hprof <pid>` | 同左，或 `jcmd <pid> GC.heap_dump x.hprof` |
| 分析堆转储 | `jhat`、MAT、VisualVM | `jhat` 已移除；用 MAT、VisualVM（单独下载） |
| 类加载器统计 | `jmap -clstats`（JDK 7 为 `-permstat`） | `jcmd <pid> VM.classloader_stats` |
| 本地内存 | `-XX:NativeMemoryTracking=summary` 后 `jcmd <pid> VM.native_memory summary` | 同左 |
| 飞行记录 | 8u262 起 OpenJDK 含 JFR | `-XX:StartFlightRecording=duration=60s,filename=rec.jfr` |

## 默认值对照（本机实测，64 位 Server VM）

| 参数 | JDK 8 | JDK 17 | 原书（JDK 1.6/1.7） |
| --- | --- | --- | --- |
| 默认收集器（64 位 Server VM，实测环境） | Parallel | G1 | Server 模式 Parallel Scavenge + Serial Old；其他环境按自动选择条件核验 |
| MaxGCPauseMillis | 未设置 | 200 | — |
| G1HeapRegionSize | — | 4MB（按堆大小自动计算） | — |
| InitiatingHeapOccupancyPercent | 45 | 45 | — |
| MaxTenuringThreshold | 15 | 15 | 15 |
| NewRatio / SurvivorRatio | 2 / 8 | 2 / 8 | 2 / 8 |
| CompileThreshold | 10000 | 10000 | Client 1500 / Server 10000 |
| MaxInlineSize / FreqInlineSize | 35 / 325 | 35 / 325 | 35 / 325 |
| InlineSmallCode | 2000 | 2500 | 1000 |
| MetaspaceSize | 约 20.8MB | 约 21MB | 无（永久代） |
| MaxMetaspaceSize | 无上限 | 无上限 | — |
| TieredCompilation | true | true | JDK 1.7 前需手动开启 |
| UseBiasedLocking | true | false（JDK 15 起默认禁用并弃用） | true |
| MaxRAMPercentage | 25.0 | 25.0 | — |
| ParallelRefProcEnabled | — | true | — |
| ZProactive / ZUncommit | — | true / true | — |
| ZCollectionInterval | — | 0（不按固定间隔触发，不是禁用 GC） | — |

## 网络模板常见错误（均来自本技能的参考文章，实测）

| 出现在 | 错误 | 正确做法 |
| --- | --- | --- |
| 标称 JDK 17 的推荐参数 | 混入 `UseGCLogFileRotation`、`PrintGCDateStamps`、`TraceClassLoading` | 按上方对照表改为 `-Xlog` |
| 标称兼容 JDK 8/11/17 的 G1 模板 | 使用 `-Xlog`（JDK 8 启动失败） | 按 JDK 版本分别给出日志参数 |
| G1 模板 | `-Xmn1.5g`（JDK 8/17 启动失败）；G1 下固定年轻代 | 去掉 `-Xmn`；确需固定时写整数 `-Xmn1536m` |
| ZGC 模板 | `-XX:ZHeapReservationRatio=2`（JDK 17 启动失败） | 删除 |
| ZGC 模板 | `-XX:+ZProactive`、`-XX:+ParallelRefProcEnabled` | JDK 17 默认已开启，可省略 |
| 多个模板 | `-XX:+UseContainerSupport` | Linux 构建默认开启，无需写；Windows 构建写了会启动失败 |
| 实战命令 | `-XX:UseConcMarkSweepGC` 缺少 `+` | 布尔参数必须写 `-XX:+名称` 或 `-XX:-名称` |
| 参数文章 | `-XX:+ParallelGCThreads` | 数值参数写 `-XX:ParallelGCThreads=N` |

## 官方版本与诊断参考

- [`jcmd` 命令手册](https://docs.oracle.com/en/java/javase/17/docs/specs/man/jcmd.html)：各诊断命令的影响等级与 `GC.class_histogram -all`。
- [`jhsdb` 命令手册](https://docs.oracle.com/en/java/javase/17/docs/specs/man/jhsdb.html)：附着活动进程的挂起与崩溃风险。
- [`jstack` 命令手册](https://docs.oracle.com/en/java/javase/17/docs/specs/man/jstack.html)：JDK 17 支持的选项。
- [Garbage-First 收集器调优](https://docs.oracle.com/en/java/javase/17/gctuning/garbage-first-garbage-collector-tuning.html)：自适应 IHOP 与相关参数。
- [JEP 214](https://openjdk.org/jeps/214) 与 [JEP 363](https://openjdk.org/jeps/363)：收集器组合清理及 CMS 移除时间线。
- [JEP 444](https://openjdk.org/jeps/444)：虚拟线程调度模型。
- [JVMS §5](https://docs.oracle.com/javase/specs/jvms/se17/html/jvms-5.html)：类加载、准备与初始化阶段。
