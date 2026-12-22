---
name: video-generation
description: "文生视频、生成视频、续查任务并下载 MP4。Use when generating video from a prompt or resuming a video task via Token Plan Wan, DashScope, OpenAI Videos/Sora or Ark Seedance. 不用于剪辑已有视频或仅撰写分镜。"
---

# 视频生成

1. 确认用户授权的提示词、服务、输出路径和计费范围。只使用用户信任的地址。不得要求在聊天中粘贴密钥，不读取或打印本地 `.env`、环境变量、响应原文和签名链接。仅测试时运行预览或离线测试。
2. 使用 Python 3.10+ 标准库。把下列脚本路径解析为相对本 SKILL.md 的绝对路径，在用户工作目录运行。先预览，检查协议和所需环境变量名。默认不联网。

```sh
python scripts/video.py --prompt "海浪拍打礁石" --output waves.mp4
python scripts/video.py --base-url https://api.openai.com/v1 --model-id sora-2 --prompt "海浪" --ratio 9:16
```

3. 已获真实生成授权才在同一命令末尾加 `--execute`。返回任务 ID 和最终本地路径。每个任务使用独立的未占用输出路径，所在目录需支持硬链接。默认 `--timeout 900 --interval 5`（秒），单次连接或读取最长 60 秒。
4. 中断后查看输出旁的 `.task.json`，保持原地址、模型和协议，用 `--task-id` 替换 `--prompt`，只查询并从头下载。例如 `python scripts/video.py --task-id TASK_ID --output waves.mp4 --execute`。不要改名重投。记录没有 ID 时先去服务控制台核实，绝不自动重试 POST 或换协议探测。失败、取消或未知状态停止。退出码 2 配置或任务异常，3 超时，4 网络、文件或响应错误。

## 切换服务

支持在 skill 根目录使用本地 `.env` 文件配置（由 `.env.example` 复制而来，已被 `.gitignore` 忽略，切勿提交到仓库）。配置优先级：`命令行参数 > 系统/终端环境变量 > skill 根目录 .env > 内置默认值`；`.env` 中的空值会被忽略，不会覆盖默认配置或其他专用 Key。

切换服务时并列配置 `VIDEO_BASE_URL`、`VIDEO_MODEL_ID`、`VIDEO_API_KEY`（必要时加 `VIDEO_PROTOCOL`）。命令行的 `--base-url`、`--model-id`、`--key-env`、`--protocol` 可覆盖环境变量与 `.env`；`--key-env` 只接受变量名，不接受 key 字符串。使用 HTTPS 根地址或带版本的前缀，不含完整任务路径。协议按主机、版本路径、模型前缀推断，冲突或未知时核实服务文档后指定 `--protocol dashscope|openai|ark` 或 `VIDEO_PROTOCOL`。

Key 选择顺序是：显式 `--key-env`，否则任务状态里保存的变量名，最后才是存在的 `VIDEO_API_KEY`，再否则按服务使用原有专用变量。显式变量缺失直接拒绝，绝不回退。`VIDEO_API_KEY` 优先于专用变量；它只按用户显式配置的通用变量使用。`TOKEN_PLAN_API_KEY` 被硬限制在官方 Token Plan 地址，不能通过 `--key-env` 发送到其他源；程序不会把任何套餐专用变量作为其他源的回退。不要把官方套餐 key 复制到通用变量或其他源变量。

- 默认 `https://token-plan.cn-beijing.maas.aliyuncs.com`、`wan3.0-video`，仅此官方源的兼容变量是 `TOKEN_PLAN_API_KEY`。DashScope 国内和国际官方源使用 `DASHSCOPE_API_KEY`。默认 `--resolution 720P --ratio 16:9 --duration 5`。
- `api.openai.com` 的兼容变量是 `OPENAI_API_KEY`，multipart `/v1/videos`，默认 4 秒、横屏 1280x720，竖屏 720x1280，其他尺寸用 `--size`。成功后 GET 任务的 `/content`。
- `ark.cn-beijing.volces.com` 的兼容变量是 `ARK_API_KEY`，Seedance 文本任务 `/api/v3/contents/generations/tasks`。按模型支持范围设置时长和画幅。
- 例：`$env:VIDEO_BASE_URL='https://api.openai.com/v1'; $env:VIDEO_MODEL_ID='sora-2'; $env:VIDEO_API_KEY=$env:MY_VIDEO_KEY`，或直接运行 `python scripts/video.py --key-env MY_VIDEO_KEY --prompt "海浪"`。变量值只在认证请求中使用，不打印、不写入 task 文件；预览仅输出变量名和来源（`env` / `.env` / `missing`）。服务认证请求不跟随重定向，内容重定向及签名链接下载不带凭据。

离线回归：运行 `python -B scripts/test_video.py`，使用模拟传输和假值，覆盖通用 key 优先、`--key-env` 切换、缺失拒绝和套餐 key 隔离；不读取真实服务密钥、不调用网络。
