# JIT 编译与执行引擎

## 目录

- 运行模式
- 分层编译与触发阈值
- 查看编译行为
- 主要优化与逆优化
- 常见问题
- 栈帧与字节码要点
- javac 与语法糖

## 运行模式

- 默认混合模式（`java -version` 显示 `mixed mode`）；`-Xint` 纯解释（显著变慢），`-Xcomp` 首次调用即编译（启动更慢，且失去基于 profile 的优化）。
- 64 位 JDK 只有 Server VM；`-client`/`-server` 在现代 JDK 中基本无效。
- JDK 8 起分层编译默认开启（`TieredCompilation=true`，JDK 8/17 实测）：先解释，C1 带 profile 编译，热点再由 C2 深度优化。原书称 JDK 1.7 Server 模式默认开启，资料间有分歧，以实测为准。

## 分层编译与触发阈值

- 方法调用计数器与回边（循环）计数器之和超过阈值时触发编译；循环体热时触发 OSR（栈上替换）。
- `CompileThreshold` 默认 10000（JDK 8/17 实测），原书为 Client 1500 / Server 10000；启用分层编译时 HotSpot 忽略此参数，阈值由 `Tier3InvocationThreshold`、`Tier4InvocationThreshold` 等控制。
- 调用计数器默认随时间衰减（`UseCounterDecay`，半衰期 `CounterHalfLifeTime`），统计的是热度而非累计次数；回边计数器不衰减。
- OSR 阈值由 `OnStackReplacePercentage` 间接决定，`BackEdgeThreshold` 未被使用（原书与分享的 HotSpot 6/7 语境）。
- 编译默认在后台线程进行，期间继续解释执行；`-XX:-BackgroundCompilation` 或 `-Xbatch` 让线程等待编译完成，仅用于实验。

## 查看编译行为

| 参数 | 用途 | 前提 |
| --- | --- | --- |
| `-XX:+PrintCompilation` | 打印被编译的方法；带 `%` 的是 OSR 编译 | 产品版可用（JDK 8/17 实测） |
| `-XX:+UnlockDiagnosticVMOptions -XX:+PrintInlining` | 内联决策，如 `inline (hot)`、`too big` | PrintInlining 是诊断参数 |
| `-XX:+UnlockDiagnosticVMOptions -XX:+PrintAssembly` | 输出机器码 | 需安装 hsdis 反汇编插件 |
| `-XX:+UnlockDiagnosticVMOptions -XX:+PrintOptoAssembly` | C2 编译后的汇编诊断输出 | JDK 17 产品版接受此参数；输出详细程度取决于构建，不等同于 Ideal 图导出 |
| `-XX:+LogCompilation` | 输出 XML 编译日志，供 JITWatch 分析 | 需 UnlockDiagnosticVMOptions |
| JFR 的 Compilation 事件 | 生产环境查看编译耗时与失败 | JDK 11+ / 8u262+ |

原书把 `PrintOptoAssembly` 与其他图形化编译诊断参数一并限定为 Debug/FastDebug 构建；在当前产品版 HotSpot 中，`PrintOptoAssembly` 可通过 `UnlockDiagnosticVMOptions` 使用。`PrintCFGToFile`、`PrintIdealGraphFile` 仍需按目标构建验证。

## 主要优化与逆优化

- 方法内联：最重要的优化，为其他优化打基础。`MaxInlineSize=35`、`FreqInlineSize=325`（字节码字节数，JDK 8/17 实测）；`InlineSmallCode` JDK 8 为 2000、JDK 17 为 2500（原书写 1000）。超大方法不会被内联，拆分热点方法有助于内联。
- 虚方法内联依赖类层次分析（CHA）和内联缓存；加载了改变继承关系的新类、走到 uncommon trap 或接入调试器时会逆优化，退回解释执行或重新编译。
- 逃逸分析：`DoEscapeAnalysis`、`EliminateAllocations`（标量替换）、`EliminateLocks`（同步消除）默认开启（JDK 8/17 均可用）。HotSpot 用标量替换而非真正的栈上分配；效果依赖内联，方法过大时可能失效。
- 其他：公共子表达式消除、数组边界检查消除、空检查消除（对象经常为 null 时隐式空检查反而更慢，HotSpot 会按 profile 改为显式检查）。
- C2 会删除无副作用的空循环，空循环不能用作延时。

## 常见问题

- **启动后一段时间慢（预热）**：JIT 尚未编译热点。可预热流量、使用 CDS/AppCDS 减少类加载时间（`-Xshare`、JDK 13+ `-XX:ArchiveClassesAtExit`），或考虑 JDK 的 AOT 相关特性（按版本验证）。
- **微基准结果反常**：常量折叠、死代码消除、OSR 都会扭曲结果；用 JMH，不要相信手写的计时循环。
- **CodeCache 满**：日志出现 `CodeCache is full. Compiler has been disabled`，之后性能骤降。调大 `-XX:ReservedCodeCacheSize`，查看 `jcmd <pid> Compiler.codecache`（需验证）。
- **方法反复编译/逆优化**：`PrintCompilation` 中出现 `made not entrant` 循环，通常是类型 profile 不稳定（多态调用点）。

## 栈帧与字节码要点

- 栈帧大小在编译期确定（Code 属性的 `max_stack`、`max_locals`）；long/double 占两个 slot；作用域不重叠的局部变量可复用 slot。
- 解释执行时，离开作用域的大对象若其 slot 未被复用，仍被栈帧引用而不能回收；JIT 编译后此问题消失。优先用缩小作用域解决，不必普遍赋 null。
- 方法调用：静态方法用 `invokestatic`，构造器和显式 `super` 调用使用 `invokespecial`；`final` 实例方法虽然不能被重写，字节码仍可使用 `invokevirtual`。私有方法调用指令随编译器/JDK 版本而变，以 `javap -c` 为准。重载按编译期静态类型选择，重写按运行期实际类型分派；`invokedynamic` 支撑 lambda 和 JDK 9+ 的字符串拼接。
- 查看字节码：`javac -g X.java` 后 `javap -c -s -l -v X`。

## javac 与语法糖

- javac 从 JDK 1.3 起忽略 `-O`，除常量折叠和条件编译外基本不优化，优化交给 JIT；局部变量声明 `final` 对运行期无影响。
- 泛型擦除：运行期没有类型参数，编译器插入强制转换；重载时擦除后签名冲突会编译失败。
- 自动装箱：包装类 `==` 比较的是引用，`Integer` 默认只缓存 -128~127；`equals` 不做类型转换，`Long.equals(Integer)` 为 false。比较包装类用 `equals` 或先拆箱。
- foreach 在数组上改写为下标循环，在集合上改写为迭代器；assert 改写为 `$assertionsDisabled` 判断。
- JDK 8 及以前 `+` 拼接编译为 StringBuilder；JDK 9+ 改为 `invokedynamic`（`StringConcatFactory`）。

原书第 8、10、11 章的执行过程图、编译流程图、计数器流程图：在 原图索引 中查“第8章”“第10章”“第11章”；分享中 HotSpot 解释器与 JIT 的幻灯片在 DECK 部分。
