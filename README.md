# Copilot Workflow Kits

给 **VS Code 中的 GitHub Copilot Chat（Agent 模式）** 安装项目级工作流。每台电脑先装一个手动入口，在需要的项目里执行一次 `/kit-install frontend`。随后直接用自然语言开发和联调。需要支持 Agent Skills 和工作区 MCP 的 VS Code、Node.js 20+、npm、Git 及可访问 GitHub 的网络。

## 第一次使用

1. 下载 [kit-install.zip](https://github.com/TiMoNavi/copilot-workflow-kits/releases/download/v1.0.0/kit-install.zip)，将包中的 `kit-install` 文件夹解压到用户目录的 `.copilot/skills/`。确认最终路径是 `~/.copilot/skills/kit-install/SKILL.md`。使用 WSL、容器或 SSH 时，入口和运行时放在运行 Copilot 工具的对应环境。
2. 在 VS Code 打开业务项目根目录，在 Copilot Chat 的 Agent 模式输入 `/kit-install frontend`。多根工作区可以在指令后指定目标项目。必要时运行 `Developer: Reload Window` 刷新技能发现。
3. 在 `MCP: List Servers` 中启动 Playwright 服务，并处理 VS Code 的信任提示。若项目已经配置了可识别的 Playwright MCP，会显示复用的服务名。
4. 直接描述业务需求，例如“给订单详情增加退款入口，按后端权限和状态规则实现，在浏览器验证刷新后的结果”。后端分仓时，可将其加入同一工作区。

## 工作包

| 仓库目录 | 安装位置和用途 |
| --- | --- |
| `bootstrap/kit-install/` | 用户级手动入口。只在调用时从 GitHub 克隆固定发行标签并部署到所选根目录。 |
| `kits/frontend/skills/` | 项目的 `.github/skills/`。包括 Anthropic 页面设计、Vercel UI 审查、React/Next.js 性能和前后端联调。 |
| `kits/frontend/mcp/playwright/` | 项目的 `.copilot-kits/frontend/playwright/`。包含浏览器启动器和依赖锁文件。VS Code 在 `.vscode/mcp.json` 中发现服务。 |
| `scripts/` | 部署脚本及用于保留 JSONC 注释和已有 MCP 配置的解析器。 |

安装器保留其他服务和原有项目指令。相同内容可重复部署；有同名文件冲突时列出路径并退出。项目团队可把生成的 Skills、MCP 配置、启动器和锁文件一起提交。团队成员打开已部署的项目即可使用；用户级入口只用于部署。

## 浏览器运行时

安装时检查目标项目 `.vscode/mcp.json` 中可识别的 Playwright 启动命令。默认启动器启动时依次检查项目的 `@playwright/mcp`、当前用户的共享缓存、npm 全局模块。找不到时按锁文件安装到用户缓存，下一项目可复用。普通 `playwright` 测试库和 MCP 服务分别检测。浏览器优先复用已安装的 Edge、Chrome 或 Chromium，缺少时通过 Playwright 安装 Chromium。Linux 可能需要系统浏览器依赖。自定义远端服务和任意包装命令无法自动识别。

工作包不附带 Copilot 账号、模型配置或 API 密钥。第三方来源见 [SOURCES.md](SOURCES.md)。
