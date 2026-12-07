---
name: kit-install
description: 手动把指定版本的工作包从 TiMoNavi/copilot-workflow-kits 安装到当前 VS Code Copilot 项目。
argument-hint: frontend
disable-model-invocation: true
user-invocable: true
---

用户输入 `/kit-install frontend` 时执行安装。当前发行版提供 frontend。先定位当前打开的业务项目根目录。多根工作区优先使用用户指明的根，目标仍不清楚时请用户选择。

通过终端运行此 Skill 同目录的 `install.mjs`，传入包名和目标根目录的绝对路径。对默认用户安装位置，PowerShell 使用：

```powershell
node "$HOME/.copilot/skills/kit-install/install.mjs" frontend (Get-Location).Path
```

在 macOS/Linux 中使用 `node "$HOME/.copilot/skills/kit-install/install.mjs" frontend "$PWD"`。先确认终端位于上述项目根目录。安装脚本从固定 GitHub 发行标签下载源码，检查冲突并注册项目级 MCP。

回报安装器的实际输出。VS Code 提示时让用户信任 MCP；在当前会话已提供浏览器工具时可用只读页面验证，否则告知从 MCP: List Servers 启动相应服务。保留用户已有 MCP 的启动设置。
