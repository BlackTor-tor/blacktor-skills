# GC、收集器与参数基线

## 目录

- 收集器选择
- 参数基线（JDK 17 G1 / ZGC，JDK 8）
- 频繁 Full GC 的排查
- 停顿过长的排查
- 读 GC 日志
- 分配与晋升规则
- 各收集器要点
- 回收算法与安全点

## 收集器选择

| 场景 | JDK 17/21 建议 | JDK 8 建议 |
| --- | --- | --- |
| 一般服务，堆 4–32GB，停顿目标约 100–200ms | G1（Server-class 环境通常为默认；按实际 VM 与自动选择条件确认） | G1（需 `-XX:+UseG1GC`），或 ParNew+CMS |
| 停顿要求毫秒级，或堆很大 | ZGC（JDK 21 建议加 `-XX:+ZGenerational`，JDK 23+ 默认分代） | 无对应选项，G1 调低停顿目标 |
| 批处理、吞吐优先，可接受较长停顿 | Parallel（`-XX:+UseParallelGC`） | Parallel（默认） |
| 单核或很小的堆（几百 MB 以内）、客户端工具 | Serial | Serial |

原书的建议仍适用：现有收集器没有问题就不要换；换之前先有 GC 日志证明问题出在收集器上。

## 参数基线

下面是起点而不是最优值，具体数值按负载和实测调整。所有写法交付前要在目标 JDK 上用 `java <参数> -version` 验证。

JDK 17，G1：

```bash
-XX:+UseG1GC
-Xms4g -Xmx4g
-XX:MaxMetaspaceSize=512m
-XX:MaxDirectMemorySize=1g
-XX:MaxGCPauseMillis=200
-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/data/logs/jvm/
-Xlog:gc*,gc+age=trace,safepoint:file=/data/logs/jvm/gc-%p-%t.log:time,uptime,level,tags:filecount=10,filesize=50m
```

JDK 17，ZGC：将 `-XX:+UseG1GC` 改为 `-XX:+UseZGC`，去掉 `-XX:MaxGCPauseMillis=200`；不要写 `ZHeapReservationRatio`（不存在，启动失败）和 `ZGenerational`（JDK 21 才有）。`ZCollectionInterval` 默认 0，不是禁用 GC；`ZUncommit` 在 `-Xms` 等于 `-Xmx` 时不生效。

JDK 8：

```bash
-Xms4g -Xmx4g -XX:MetaspaceSize=256m -XX:MaxMetaspaceSize=512m
-XX:+UseG1GC -XX:MaxGCPauseMillis=200
-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/data/logs/jvm/
-XX:+PrintGCDetails -XX:+PrintGCDateStamps -XX:+PrintGCApplicationStoppedTime
-Xloggc:/data/logs/jvm/gc.log -XX:+UseGCLogFileRotation -XX:NumberOfGCLogFiles=10 -XX:GCLogFileSize=50M
```

说明：

- `-Xms` 等于 `-Xmx`：避免运行中扩容收缩带来的额外 GC 和抖动（原书 Eclipse 实战通过固定堆与永久代消除了扩容引起的 Full GC）。
- G1 不用 `-Xmn`、`NewRatio` 固定年轻代，以保留停顿目标的自适应调整。JDK 17 ZGC 不分代，JDK 21 分代 ZGC 自行调整代大小，不套用这些传统年轻代参数。
- 容器中可用 `-XX:MaxRAMPercentage=70` 代替固定 `-Xmx`，预算方法见 「内存与 OOM」参考。
- `-XX:+DisableExplicitGC` 不放进基线：它会让直接内存的补救回收失效。需要屏蔽 RMI 的周期性 `System.gc()` 时，优先调大 `sun.rmi.dgc.client.gcInterval`/`server.gcInterval`。

## 频繁 Full GC 的排查

1. `jstat -gcutil <pid> 1000 30`，看 FGC 增速以及每次 Full GC 后老年代 O 是否回落。
2. JDK 8 可用 `jstat -gccause` 的 LGCC 字段看最近一次 GC 的原因；JDK 9+ 在 GC 日志中看 Pause 原因。
3. 按原因处理：

| 原因（日志/LGCC） | 含义 | 处理 |
| --- | --- | --- |
| `System.gc()` | 代码或框架显式调用（RMI、直接内存补救） | 找调用方；RMI 调 gcInterval |
| `Metadata GC Threshold` | 元空间达到阈值 | 调大 `MetaspaceSize`；若持续增长按类泄漏查 |
| `Allocation Failure` 且老年代回不来 | 存活对象太多或泄漏 | 按 「内存与 OOM」参考 查泄漏 |
| `promotion failed` / `to-space exhausted`（G1） | 晋升时老年代放不下 | 先检查分配/晋升速率、并发标记是否来得及及可用余量，再按证据调堆或负载。开启自适应 IHOP（默认）时，`InitiatingHeapOccupancyPercent` 主要用于自适应预测器建立前；要固定该阈值需结合 `G1UseAdaptiveIHOP` 验证 |
| `concurrent mode failure`（CMS） | 并发收集期间老年代被填满，退化为 Serial Old | 调低 `CMSInitiatingOccupancyFraction` 提前触发，或换 G1 |
| `Ergonomics`（Parallel） | 自适应策略判断老年代不够 | 看晋升速率与老年代大小 |
| G1 `Humongous Allocation` | 大于半个 Region 的对象 | 减少大数组/大对象，或调大 `G1HeapRegionSize` |

4. Survivor 过小会让对象提前晋升，老年代被短命对象撑满（资料案例调大 Survivor 后晋升量从 10% 降到几百 KB）。看 `gc+age` 日志中各年龄的大小。

## 停顿过长的排查

- 单次 Young GC 长：存活对象多，复制成本高。减少年轻代存活对象（大批量查询分批、缓存移出堆）。
- `real` 远大于 `user+sys`：线程在等 CPU 或内存被换出到 swap；检查 swap、CPU 争抢、容器 CPU 限额。
- 安全点等待长：`-Xlog:safepoint` 看 time-to-safepoint，并结合目标 JDK、热点代码和编译结果定位；不要假定计数循环都缺少安全点轮询。
- 大堆 + Parallel/CMS Full GC：资料中 12GB 堆一次 Full GC 停顿 14 秒，65GB 堆 PS 停顿数十秒到两分钟。改用 G1/ZGC，或拆成多个小堆实例。
- `MaxGCPauseMillis` 设得过小会让年轻代过小、GC 更频繁、吞吐下降，不要低于实际能达到的水平。

## 读 GC 日志

- JDK 9+ 统一日志每行带 `[uptime][level][tags]`，`Pause Young (Normal)`、`Pause Full`、`Pause Remark` 等行末给出停顿毫秒数和堆变化 `前->后(总)`。
- JDK 8 的 `[GC (Allocation Failure) [PSYoungGen: 前->后(总)] 堆前->堆后(总), 秒]`；`[Full GC` 表示这次有 Stop-The-World，不等于只收老年代。
- 区域名随收集器而变：DefNew（Serial）、ParNew、PSYoungGen（Parallel）、Tenured、ParOldGen、CMS 等。
- `[Times: user=… sys=… real=…]`：多核并行收集时 user+sys 大于 real 是正常的。
- 工具：GCViewer、GCeasy 等可汇总吞吐量、停顿分布。GC 时间占比一般应低于 10%。

## 分配与晋升规则（经典分代收集器）

- 对象优先在 Eden 分配，Eden 不足触发 Minor GC。
- `-XX:PretenureSizeThreshold=<字节数>` 是针对部分传统收集器的大对象分配阈值；Parallel 即使接受该参数，也不以它改变分配策略。G1 使用 Humongous Region 机制。
- 年龄超过 `MaxTenuringThreshold`（默认 15，上限 15）晋升。
- 动态年龄判定：从较小年龄开始累加对象占用；累计超过 Survivor 的目标占用（由 `TargetSurvivorRatio` 等决定）时得到候选阈值，再受 `MaxTenuringThreshold` 上限约束。对照实际年龄日志分析，不能只比较一个年龄桶。
- 空间分配担保（JDK 6u24 之后）：老年代最大连续空间 ≥ 新生代对象总大小，或 ≥ 历次平均晋升大小时做 Minor GC，否则做 Full GC；`HandlePromotionFailure` 不再起作用。
- 原书参数表把晋升年龄误对应到 `PretenureSizeThreshold`，以 `MaxTenuringThreshold` 为准。

## 各收集器要点

| 收集器 | 区域 | 要点 |
| --- | --- | --- |
| Serial / Serial Old | 新 / 老 | 单线程，全程停顿；Serial Old 也是 CMS 失败时的后备 |
| ParNew | 新 | Serial 的多线程版；JDK 8–13 中与 CMS 配合；CMS/ParNew 实现于 JDK 14 移除。独立参数或特定组合的移除不等于 ParNew 实现移除 |
| Parallel Scavenge / Parallel Old | 新 / 老 | 吞吐优先；`MaxGCPauseMillis`、`GCTimeRatio`（默认 99，即允许约 1% GC 时间）；`UseAdaptiveSizePolicy` 自动调分代 |
| CMS | 老 | 初始标记、重新标记两次 STW，并发标记/清除；有浮动垃圾和碎片；并发线程数默认 (CPU数+3)/4；JDK 14 移除 |
| G1 | 全堆 Region | 按停顿目标选择回收价值最高的 Region；Mixed GC；`InitiatingHeapOccupancyPercent` 默认 45 |
| ZGC | 全堆 | 并发整理，停顿通常在毫秒级且与堆大小基本无关；JDK 15 正式可用；出现 `Allocation Stall` 说明回收跟不上分配，加大堆、增加并发线程或降低分配速率 |
| Shenandoah | 全堆 | 并发整理，需构建包含（本机 Temurin 17 可用） |

CMS 默认触发阈值原书有 68%（JDK 1.5）和 92%（JDK 1.6）两种说法，不要当作统一默认值。

## 回收算法与安全点

- 判断存活用可达性分析，GC Roots 包括栈中引用、类静态属性、常量、JNI 引用等。
- 引用强度：强 > 软（内存不足时回收，适合缓存） > 弱（只被弱引用关联的对象在下次 GC 回收） > 虚（只用于回收通知）。
- 算法：标记-清除（有碎片）、复制（新生代，Eden:Survivor 默认 8:1:1）、标记-整理（老年代）、分代收集。
- 枚举根节点需要停顿；线程只在安全点或安全区域停下，安全点通常在方法调用、循环回边、异常跳转处。

原书第 3 章的算法示意图、收集器线程图、G1 测试数据：在 原图索引 中查“第3章”。
