# Java 内存模型、线程与锁

## 目录

- 排障入口
- volatile 与先行发生
- 线程实现与状态
- 锁的选择与锁优化
- Mark Word
- 版本差异

## 排障入口

| 现象 | 可能原因 | 证据 |
| --- | --- | --- |
| 计数结果偶尔偏小 | 复合操作非原子（`count++` 即使 volatile） | 改用 `AtomicInteger`/`LongAdder` 或加锁后复测 |
| 一个线程修改标志，另一个线程看不到 | 缺少可见性保证 | 标志加 volatile |
| 单例偶尔拿到“未初始化完”的对象 | DCL 缺 volatile，或构造器中 this 逃逸 | 检查实例字段是否 volatile、构造器是否发布 this |
| 大量线程 BLOCKED 在同一把锁 | 锁竞争 | 连续 jstack，看等待的 monitor 地址与持有者 |
| 系统 CPU（sy）高、上下文切换多 | 激烈锁竞争导致频繁阻塞唤醒 | `vmstat` 的 cs；JFR 的 Java Monitor Blocked 事件 |
| “线程安全”容器仍出错 | Vector、synchronizedList 只是相对线程安全，检查再操作的复合动作未同步 | 找 `if (size()...) get(...)` 这类代码 |

## volatile 与先行发生

- volatile 保证可见性和禁止指令重排序，不保证复合运算的原子性。原书实验：20 个线程各对 volatile 变量自增 10000 次，结果总小于 200000；改用 `AtomicInteger` 后得到 200000。
- 适用条件：运算结果不依赖当前值，或只有一个线程写；变量不与其他状态变量共同参与不变式。
- 典型用途：状态标志、DCL 单例的实例字段（JDK 5 起 volatile 语义修复后 DCL 才安全）。
- 实现：写 volatile 后插入内存屏障（x86 上为 `lock addl $0x0,(%esp)`）；读开销接近普通变量，写稍慢，通常仍比加锁便宜。
- 判断线程安全以先行发生（happens-before）为准，时间先后与先行发生无关。规则：程序次序、同一锁的解锁先于后续加锁、volatile 写先于后续读、`Thread.start()` 先于线程内动作、线程内动作先于其终止检测（`join` 返回、`isAlive()` 为 false）、`interrupt()` 先于被中断检测、构造完成先于 `finalize()`、传递性。
- final 字段在构造器中赋值且 this 未逃逸时，其他线程能看到正确的值。
- long/double 规范允许非原子读写，但主流商用 JVM 都以原子方式实现（原书语境）。

## 线程实现与状态

- 在 Windows 和 Linux 上，Java 平台线程一对一映射到内核线程；线程优先级依赖操作系统，不可靠，不要用于正确性。
- JDK 21 的虚拟线程由少量平台线程承载大量虚拟线程，属于多对多调度；在 `synchronized` 中阻塞可能钉住载体线程。JDK 24 的 JEP 491 移除了大部分此类钉住情形，遇到 JNI/native 调用等情况仍按目标版本核实。
- 状态：NEW、RUNNABLE、BLOCKED（等 monitor）、WAITING、TIMED_WAITING、TERMINATED，共 6 种（原书正文称 5 种却列了 6 项）。`wait()` 释放监视器，`sleep()`、`park()` 不释放已持有的锁。

## 锁的选择与锁优化

- 互斥同步：`synchronized`（编译为 monitorenter/monitorexit，可重入）与 `ReentrantLock`。JDK 6 起两者性能基本持平，优先 synchronized；需要可中断、超时、公平锁或多个条件时用 ReentrantLock。
- 非阻塞同步：CAS（`Atomic*`），存在 ABA 问题，可用 `AtomicStampedReference`，原书认为必要时改用互斥同步更直接。
- 无同步方案：不共享数据、不可变对象、`ThreadLocal`（线程池中用完要 `remove()`，否则数据串用并泄漏）。
- 锁优化（JVM 自动完成，无需参数）：
  - 自适应自旋：根据上次自旋结果调整。原书的 `-XX:+UseSpinning`、`-XX:PreBlockSpin` 在 JDK 8 上已不存在（实测）。
  - 锁消除：依赖逃逸分析，不逃逸对象上的锁被删除。
  - 锁粗化：对同一对象的连续加锁解锁合并为一次。
  - 轻量级锁：无竞争时用 CAS 替代互斥量；有竞争时膨胀为重量级锁，反而比直接用重量级锁更慢。
  - 偏向锁：JDK 6 起默认开启，JDK 15 弃用（JDK 17 使用会告警，实测），JDK 18 移除。旧版本中锁大多被多个线程竞争时，`-XX:-UseBiasedLocking` 关闭反而可能更快。

## Mark Word（32 位 HotSpot，原书表 13-1）

| 状态 | 低 2 位标志 | 存储内容 |
| --- | --- | --- |
| 未锁定 | 01（偏向位 0） | 哈希码 25bit、分代年龄 4bit |
| 可偏向 | 01（偏向位 1） | 线程 ID、Epoch、分代年龄 |
| 轻量级锁定 | 00 | 指向栈中锁记录的指针 |
| 重量级锁定 | 10 | 指向重量级锁（monitor）的指针 |
| GC 标记 | 11 | 空 |

未锁定与可偏向的低两位都是 01，只看这两位无法区分，还要看偏向位。对象一旦计算过 identity hashCode 就不能再偏向。64 位布局不同，可用 JOL（`ClassLayout.parseInstance(obj).toPrintable()`）查看实际对象头。

## 版本差异

- 自旋参数：原书 JDK 1.4.2/1.6 的参数已不存在。
- 偏向锁：JDK 15 弃用、18 移除。
- 原书称“synchronized 与 ReentrantLock 吞吐量差距”的图来自 JDK 5，原书自己说明 JDK 6 后已基本持平。

原书第 12、13 章的内存模型图、线程状态图、锁状态图：在 原图索引 中查“第12章”“第13章”。
