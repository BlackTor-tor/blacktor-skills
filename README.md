# blacktor-skills

本仓库用于整理和沉淀各类技能、方案、规范、脚本与资料。内容按领域分类存放，根目录 README 作为总索引。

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

## 技能索引

| 技能 | 分类 | IDE/工具 | 目录 | 说明 |
| --- | --- | --- | --- | --- |
| sard-uniapp | 前端 | Codex | [01-前端/codex/sard-uniapp](./01-前端/codex/sard-uniapp/) | 适用于 uni-app + Vue 3 的 H5、微信小程序、支付宝小程序、App Vue 等前端项目开发，覆盖 Sard Uniapp 组件、主题、工具、配置与文档检索 |
| wechat-miniprogram-design | 前端 | Codex | [01-前端/codex/wechat-miniprogram-design](./01-前端/codex/wechat-miniprogram-design/) | 适用于微信小程序前端页面设计、组件规范、rpx 尺寸、胶囊/安全区适配、隐私授权、审核合规和上线前 UI 自查 |

## 安装说明

当前仓库按「分类 / IDE 或工具 / skill」组织，例如 `01-前端/codex/sard-uniapp`。目前已上传的 skills 主要兼容 Codex 使用。其它 IDE、Agent 工具或插件系统如需使用，请自行处理目录结构、元数据读取、触发规则和资源加载等兼容性问题。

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
