# 类加载与类文件

## 目录

- 常见报错对照
- 类加载过程与初始化时机
- 类加载器与双亲委派
- Tomcat、OSGi、SPI
- 类文件版本
- 诊断方法

## 常见报错对照

| 报错 | 常见原因 | 先查 |
| --- | --- | --- |
| `ClassNotFoundException` | 显式加载（`Class.forName`、`loadClass`）时 classpath 中找不到 | 依赖是否打包、类加载器是否正确（Web 容器、SPI） |
| `NoClassDefFoundError` | 编译时存在、运行时找不到；或该类静态初始化曾失败（后续访问都报此错） | 首次报错的 `ExceptionInInitializerError` 及其 cause |
| `NoSuchMethodError` / `NoSuchFieldError` / `IllegalAccessError` / `AbstractMethodError` | 解析符号引用失败，几乎都是同一依赖有多个版本 | `mvn dependency:tree` / `gradle dependencies`；`-Xlog:class+load` 看类实际从哪个 jar 加载 |
| `ClassCastException: X cannot be cast to X` | 同名类被两个类加载器各加载一次，被视为不同类型 | 类加载器隔离与重复加载 |
| `UnsupportedClassVersionError` | class 文件主版本号高于运行时 JDK | 编译目标版本与运行 JDK |
| `SecurityException: Prohibited package name: java.lang` | 自定义加载器尝试定义 `java.*` 下的类 | 不要用 `java.` 包名 |
| `OutOfMemoryError: Metaspace` | 动态生成类或类加载器泄漏 | 「内存与 OOM」参考 |

## 类加载过程与初始化时机

阶段：加载 → 验证 → 准备 → 解析 → 初始化 → 使用 → 卸载。

- 准备阶段给类变量分配存储并设置默认值。初始化阶段才执行静态字段赋值和 `<clinit>()`；带 `ConstantValue` 属性的编译期常量在初始化阶段按规范赋值，HotSpot 可在实现中更早准备其值。
- 初始化执行 `<clinit>()`（静态赋值与 static 块，按源码顺序）；父类先于子类初始化。
- `<clinit>()` 在多线程下加锁执行：其中的耗时操作或死循环会让其他使用该类的线程隐蔽地阻塞，jstack 中表现为等在类初始化上。
- 必须立即初始化的情况（原书称 5 种）：`new`/读写静态字段/调用静态方法、反射调用、初始化子类时先初始化父类、主类、JDK 7 方法句柄解析到静态成员。JDK 8 起含 default 方法的接口在实现类初始化时也会初始化（需验证）。
- 被动引用不会触发的情况——排查 static 块未执行时要分清哪个类不初始化：
  - 通过子类引用父类静态字段：子类不初始化，父类初始化。
  - 定义数组：元素类不初始化（虚拟机生成的数组类会初始化）。
  - 引用编译期常量：定义常量的类不初始化（常量已内联到调用方）。
- 修改了常量值却不生效：调用方编译时已内联旧值，需要重新编译调用方。

## 类加载器与双亲委派

- 类的唯一性由“类加载器 + 类全名”共同决定，同一 class 文件被两个加载器加载，`instanceof` 和类型转换都失败。
- 双亲委派：先请父加载器加载，父加载不到才自己加载，保证核心类只由启动类加载器加载。
- JDK 8 层次：Bootstrap（`jre/lib`、rt.jar）→ Extension（`jre/lib/ext`）→ Application（classpath）。JDK 9 起改为 Bootstrap → Platform → Application，rt.jar 与 ext 目录取消。
- 自定义加载器应重写 `findClass`，而不是 `loadClass`，以保留委派逻辑。
- 委派被“破坏”的三种情况：JDK 1.2 前的旧代码重写 `loadClass`；SPI 需要父加载器回调子加载器（线程上下文类加载器）；热部署与 OSGi 的网状委派。

## Tomcat、OSGi、SPI

- Tomcat：每个 Web 应用有独立的 WebappClassLoader，默认先在本应用中查找（Servlet 规范推荐），`java.*` 和容器类仍委派给父加载器；共享库放在 Shared/Common 加载器可避免每个应用各加载一份、撑大方法区。Tomcat 6 需配置 `server.loader`、`shared.loader` 才启用独立的 Catalina/Shared 加载器。
- 重新部署后元空间不降：旧 WebappClassLoader 被线程、ThreadLocal、JDBC 驱动注册、静态缓存持有，导致整组类无法卸载。
- SPI（JDBC、JNDI、JAXB 等）通过线程上下文类加载器加载实现类，它默认继承父线程，未设置时为应用类加载器。线程池中的线程可能带着错误的上下文加载器。
- OSGi：Bundle 间网状委派；Bundle 互相依赖时可能类加载死锁（`loadClass` 为 synchronized），可用 `osgi.classloader.singleThreadLoads` 串行化，代价是性能；JDK 7 起类加载器可注册为并行加载。

## 类文件版本

| JDK | 主版本号 |
| --- | --- |
| 1.1 | 45 |
| 1.2 / 1.3 / 1.4 | 46 / 47 / 48 |
| 5 / 6 / 7 / 8 | 49 / 50 / 51 / 52 |
| 11 / 17 / 21 | 55 / 61 / 65 |

查看：`javap -v X.class | grep major`。虚拟机拒绝执行主版本号高于自身的 class 文件。原书只覆盖到 51（JDK 7），52 及以后来自规范，需验证。

其他：单个方法字节码不得超过 65535 字节（巨大的 JSP 或生成代码会编译失败）；`javac -g:none` 去掉行号和局部变量表，异常堆栈将没有行号。

## 诊断方法

- 类从哪里加载：JDK 9+ `-Xlog:class+load=info`，JDK 8 `-verbose:class` 或 `-XX:+TraceClassLoading`；卸载用 `class+unload`。
- 运行中统计：`jcmd <pid> VM.classloader_stats`、`jcmd <pid> VM.class_hierarchy`、`jstat -class <pid>`。
- 动态代理类落盘查看：JDK 8 用 `-Dsun.misc.ProxyGenerator.saveGeneratedFiles=true`，JDK 9+ 改为 `-Djdk.proxy.ProxyGenerator.saveGeneratedFiles=true`（需验证）。
- 验证开销：`-Xverify:none` 可缩短类加载，但会跳过安全检查，JDK 13 起弃用（需验证）；`UseSplitVerifier`、`FailOverToOldVerifier` 在 JDK 17 上启动失败（实测）。

原书第 6、7、9 章的类文件结构图、Tomcat 加载器架构图：在 原图索引 中查“第6章”“第7章”“第9章”。
