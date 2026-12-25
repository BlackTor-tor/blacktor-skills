# blacktor-skills

本仓库用于整理和沉淀各类技能、方案、规范、脚本与资料。内容按领域分类存放，根目录 README 作为总索引。

- `原创`：源码已收录在本仓库，并由本仓库维护。
- `收藏`：收录第三方项目、Skill 或资料的说明与链接，不复制其源码。
- `第三方收录`保存可追溯的第三方源码快照，附来源与安装说明。

## 总索引

| 分类 | 目录 | 内容范围 |
| --- | --- | --- |
| 前端 | [01-前端](./01-前端/) | 前端开发、页面交互、组件、样式、构建与性能优化相关内容 |
| 后端 | [02-后端](./02-后端/) | 后端服务、接口、业务逻辑、框架实践与服务端开发相关内容 |
| 数据库 | [03-数据库](./03-数据库/) | 数据库设计、SQL、迁移、备份、性能优化与数据治理相关内容 |
| 运维 | [04-运维](./04-运维/) | 部署、服务器、容器、CI/CD、监控、日志与环境维护相关内容 |
| 测试 | [05-测试](./05-测试/) | 单元测试、集成测试、端到端测试、测试策略与质量保障相关内容 |
| 产品 | [06-产品](./06-产品/) | 产品需求、原型、流程、规划、用户体验与功能设计相关内容 |
| 运营 | [07-运营](./07-运营/) | 内容运营、活动运营、增长、数据分析与用户运营相关内容 |
| 通用 | [08-通用](./08-通用/) | 跨领域通用规范、模板、方法论、工具与常用资料 |
| 其它 | [09-其它](./09-其它/) | 暂未归类或临时沉淀的内容 |

## 原创技能索引

| 技能 | 分类 | IDE/工具 | 标记 | 目录 | 说明 |
| --- | --- | --- | --- | --- | --- |
| sard-uniapp | 前端 | Codex | 原创 | [01-前端/codex/sard-uniapp](./01-前端/codex/sard-uniapp/) | 适用于 uni-app + Vue 3 的 H5、微信小程序、支付宝小程序、App Vue 等前端项目开发，覆盖 Sard Uniapp 组件、主题、工具、配置与文档检索 |
| wechat-miniprogram-design | 前端 | Codex | 原创 | [01-前端/codex/wechat-miniprogram-design](./01-前端/codex/wechat-miniprogram-design/) | 适用于微信小程序前端页面设计、组件规范、rpx 尺寸、胶囊/安全区适配、隐私授权、审核合规和上线前 UI 自查 |
| migrate-codex-user-data-windows | 通用 | Codex | 原创 | [08-通用/codex/migrate-codex-user-data-windows](./08-通用/codex/migrate-codex-user-data-windows/) | 适用于 Windows 上将 Codex 持久用户数据安全迁移到本地 NTFS 卷，覆盖进程锁、SQLite WAL、目录联接、验证与回滚 |
| create-agent-skill | 通用 | Codex / Claude Code | 原创 | [08-通用/codex/create-agent-skill](./08-通用/codex/create-agent-skill/) | 适用于按 Agent Skills 开放规范创建、改进和校验 Skills，覆盖素材提炼、description 触发优化、渐进式披露、脚本设计、平台字段差异与评估迭代 |
| jvm-tuning | 后端 | Codex / Claude Code | 原创 | [02-后端/codex/jvm-tuning](./02-后端/codex/jvm-tuning/) | 适用于 HotSpot JVM 调优与排障，覆盖 OOM、频繁 Full GC、CPU 飙高、容器内存、类加载与 JIT；参数按 JDK 8/17 实测校验，附《深入理解Java虚拟机》与莫枢分享原图索引 |
| video-generation | 运营 | Codex / Claude Code | 原创 | [07-运营/codex/video-generation](./07-运营/codex/video-generation/) | 适用于文生视频、异步任务续查与 MP4 下载，支持 Token Plan Wan、DashScope、OpenAI Videos/Sora 与 Ark Seedance，支持 skill 目录 .env 本地配置与环境变量密钥隔离，内置默认离线预览与离线回归测试 |
| relieve-windows-memory | 运维 | Codex / Claude Code | 原创 | [04-运维/codex/relieve-windows-memory](./04-运维/codex/relieve-windows-memory/) | 适用于 Windows 物理内存与系统提交余量监控、前台保护的闲置应用工作集安全回收，以及低内存静默计划任务的安装、审计、启停与卸载；内置双采样防抖、冷却控制与离线单元测试 |

## 收藏导航

第三方资源按主要使用场景归类。一个项目可能同时适用于多个平台或领域，此处只保留一个主要入口。

| 分类 | 收藏内容 |
| --- | --- |
| [前端](./01-前端/README.md) | UI/UX、设计系统、前端工程、组件库、图标、动效与视频界面 |
| [后端](./02-后端/README.md) | 工程方法、调试、TDD、架构、规范驱动开发与开发工作流 |
| [数据库](./03-数据库/README.md) | 数据库相关 Skills，等待继续补充 |
| [运维](./04-运维/README.md) | Git 高级工作流、提交规范与工程维护 |
| [测试](./05-测试/README.md) | Web 自动化测试、Playwright 与质量验证 |
| [产品](./06-产品/README.md) | PRD、功能拆解、产品规划与实施计划 |
| [运营](./07-运营/README.md) | 营销、内容、自媒体、视频、PPT 与办公交付 |
| [通用](./08-通用/README.md) | Skill 发现、浏览器、搜索、聊天记录归档、记忆、任务管理与通用工程能力 |
| [其它](./09-其它/README.md) | Agent Skills 标准、官方文档与社区资源索引 |

## 安装说明

### 第三方完整收录

| 项目 | 数量 | 标记 | 目录与安装说明 |
| --- | --- | --- | --- |
| microwind/ai-skills | 201 个技能 / 19 个分类 | 第三方收录 | [完整快照、技能清单与安装脚本](./08-通用/third-party/microwind-ai-skills/) |

### 原创技能安装

当前仓库按「分类 / IDE 或工具 / skill」组织，例如 `01-前端/codex/sard-uniapp`。目前仓库内的原创 skills 主要兼容 Codex 使用。其它 IDE、Agent 工具或插件系统如需使用，请自行处理目录结构、元数据读取、触发规则和资源加载等兼容性问题。

安装到 Codex 时，请复制具体 skill 目录到本机 Codex skills 目录，不要复制上层分类目录。

Windows 示例：

```powershell
git clone https://github.com/BlackTor-tor/blacktor-skills.git
Copy-Item ".\blacktor-skills\01-前端\codex\sard-uniapp" "$env:USERPROFILE\.codex\skills\sard-uniapp" -Recurse -Force
Copy-Item ".\blacktor-skills\01-前端\codex\wechat-miniprogram-design" "$env:USERPROFILE\.codex\skills\wechat-miniprogram-design" -Recurse -Force
```

安装后目录结构应类似：

```text
%USERPROFILE%\.codex\skills\sard-uniapp\SKILL.md
%USERPROFILE%\.codex\skills\wechat-miniprogram-design\SKILL.md
```

安装完成后，重启 Codex 或开启新会话，让 skills 元数据重新加载。

## 使用说明

1. 新增内容时优先放入对应分类目录。
2. 如果内容跨多个领域，优先放入主要使用场景对应的目录。
3. 暂时无法判断分类的内容可先放入 `其它`，后续再整理迁移。
4. 重要文档建议在对应目录内建立 README 或索引文件，方便继续扩展。
5. 标记为 `收藏` 的第三方资源仅提供索引，安装或使用前请自行检查许可证、脚本、依赖、网络访问、凭据读取和平台兼容性。

## Star History

<p align="center">
 <a href="https://www.star-history.com/BlackTor-tor/blacktor-skills">
  <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/image?repos=BlackTor-tor/blacktor-skills&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/image?repos=BlackTor-tor/blacktor-skills&type=Date" />
   <img alt="Star History Chart" src="https://api.star-history.com/image?repos=BlackTor-tor/blacktor-skills&type=Date" />
  </picture>
 </a>
</p>
