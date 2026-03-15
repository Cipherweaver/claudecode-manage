# claudecode-manage (ccm)

[English](#english) | [中文](#中文)

---

## English

> Route your dev tasks to the right AI model automatically — Claude, Gemini, or Codex, based on what you're trying to do.

```bash
ccm run "refactor auth module error handling"
# → detects REFACTOR intent → routes to Claude → retries with Codex on failure
```

### Why

When working with multiple AI CLI tools (Claude Code, Gemini CLI, Codex), you constantly decide *which model to use for what*. This tool makes that decision for you.

It detects your intent from the task description, routes to the best model, falls back automatically on failure, and keeps a session history tied to your git context.

### Install

```bash
npm install -g claudecode-manage
```

Requires **Node.js >= 18** and at least one of: `claude`, `gemini`, or `codex` CLI installed.

### Usage

```bash
# Run a task — intent is detected automatically
ccm run "refactor auth module error handling"
ccm run "implement user login page"
ccm run "fix the crash in payment service"

# Override the model
ccm run "write API docs" --model gemini

# Resume a previous session
ccm run "continue the refactor" --session sess_a1b2c3

# Check session history
ccm status
ccm status sess_a1b2c3

# Manage config
ccm config set defaultModel claude
ccm config get defaultModel
```

### How It Works

When you run a task, three things happen in sequence:

**1. Intent Detection**

Your description is scanned for keywords:

| Intent | Keywords | Routed To |
|--------|----------|-----------|
| `REFACTOR` | refactor, clean, restructure | Claude |
| `DEBUG` | fix, bug, crash, error, debug | Claude |
| `FRONTEND` | ui, component, react, vue, css | Gemini |
| `DOCS` | doc, readme, comment | Gemini |
| `BACKEND` | api, server, database, endpoint | Codex |
| `CODE_GEN` | implement, create, generate, add | Codex |

**2. Context Snapshot**

Before calling the model, a snapshot is built from:
- `git diff HEAD` — what you've changed (truncated at 4000 chars)
- Session history — last 10 exchanges (auto-summarized when longer)
- Session ID — persisted in SQLite for cross-run continuity

**3. Execution with Retry**

```
Try primary model
  ↓ fails → wait 5s → retry primary
  ↓ fails → wait 10s → try fallback model
  ↓ fails → throw with clear error
```

Routing table (from `config/roles.json`, fully editable):

```json
{
  "REFACTOR": { "primary": "claude",  "fallback": "codex"  },
  "DEBUG":    { "primary": "claude",  "fallback": "gemini" },
  "FRONTEND": { "primary": "gemini",  "fallback": "claude" },
  "DOCS":     { "primary": "gemini",  "fallback": "claude" },
  "BACKEND":  { "primary": "codex",   "fallback": "claude" },
  "CODE_GEN": { "primary": "codex",   "fallback": "gemini" }
}
```

### Architecture

```
┌─────────────────────────────────────────┐
│  CLI Layer        run / status / config  │
├─────────────────────────────────────────┤
│  Orchestration    intent → route → retry │
├─────────────────────────────────────────┤
│  Context          session + git diff     │
├─────────────────────────────────────────┤
│  Model Adapters   Claude / Gemini / Codex│
└─────────────────────────────────────────┘
```

Each model adapter spawns the corresponding CLI as a subprocess, pipes the prompt over stdin, and reads stdout. No API keys needed — uses whatever CLIs you already have installed.

### Configuration

Edit `config/roles.json` to change routing rules:

```json
{
  "routes": {
    "<INTENT>": { "primary": "<model>", "fallback": "<model>" }
  }
}
```

### Tech Stack

- **TypeScript 5** — strict mode
- **Commander.js** — CLI framework
- **better-sqlite3** — session + task persistence
- **ora + chalk** — terminal output
- **tsup** — ESM + CJS dual build
- **Vitest** — 25 tests, unit + integration

### License

MIT

---

## 中文

> 根据任务意图，自动把开发需求路由给最合适的 AI 模型 —— Claude、Gemini 或 Codex。

```bash
ccm run "重构 auth 模块的错误处理"
# → 检测到 REFACTOR 意图 → 路由到 Claude → 失败时自动切换 Codex
```

### 为什么做这个

同时使用多个 AI CLI 工具（Claude Code、Gemini CLI、Codex）时，你总要手动决定"这个任务该用哪个模型"。这个工具替你做这个决定。

它从任务描述中检测意图，路由到最适合的模型，失败时自动切换备用模型，并把会话历史与 git 上下文绑定持久化。

### 安装

```bash
npm install -g claudecode-manage
```

需要 **Node.js >= 18**，以及至少安装了以下之一：`claude`、`gemini`、`codex` CLI。

### 使用方式

```bash
# 运行任务 —— 意图自动检测
ccm run "重构 auth 模块的错误处理"
ccm run "实现用户登录页面"
ccm run "修复支付服务的崩溃问题"

# 手动指定模型
ccm run "写 API 文档" --model gemini

# 恢复已有会话
ccm run "继续重构" --session sess_a1b2c3

# 查看会话历史
ccm status
ccm status sess_a1b2c3

# 配置管理
ccm config set defaultModel claude
ccm config get defaultModel
```

### 运行流程

输入任务后，依次执行三件事：

**第一步：意图检测**

对描述做关键词匹配：

| 意图 | 关键词 | 路由到 |
|------|--------|--------|
| `REFACTOR` | refactor、重构、优化 | Claude |
| `DEBUG` | fix、bug、crash、修复、调试 | Claude |
| `FRONTEND` | ui、component、react、前端、界面 | Gemini |
| `DOCS` | doc、readme、文档、注释 | Gemini |
| `BACKEND` | api、server、数据库、后端、接口 | Codex |
| `CODE_GEN` | implement、create、实现、生成 | Codex |

**第二步：上下文构建**

调用模型前，组装快照：
- `git diff HEAD` — 你改了什么（超过 4000 字符自动截断）
- 会话历史 — 最近 10 条对话（超出后摘要压缩）
- Session ID — 写入 SQLite，跨进程持久化

**第三步：带重试的执行**

```
调用主模型
  ↓ 失败 → 等 5s → 再试一次主模型
  ↓ 失败 → 等 10s → 切换备用模型
  ↓ 失败 → 抛出清晰的错误信息
```

路由规则来自 `config/roles.json`，可自由编辑：

```json
{
  "REFACTOR": { "primary": "claude",  "fallback": "codex"  },
  "DEBUG":    { "primary": "claude",  "fallback": "gemini" },
  "FRONTEND": { "primary": "gemini",  "fallback": "claude" },
  "DOCS":     { "primary": "gemini",  "fallback": "claude" },
  "BACKEND":  { "primary": "codex",   "fallback": "claude" },
  "CODE_GEN": { "primary": "codex",   "fallback": "gemini" }
}
```

### 架构

```
┌──────────────────────────────────────────┐
│  接入层        run / status / config 命令  │
├──────────────────────────────────────────┤
│  编排层        意图检测 → 路由 → 重试策略   │
├──────────────────────────────────────────┤
│  上下文层      会话管理 + git diff 快照     │
├──────────────────────────────────────────┤
│  模型适配层    Claude / Gemini / Codex     │
└──────────────────────────────────────────┘
```

每个模型适配器以子进程方式启动对应的 CLI，通过 stdin 传入 prompt，读取 stdout 作为结果。无需 API Key，直接复用你已安装的 CLI 工具。

### 自定义路由

编辑 `config/roles.json` 修改路由规则：

```json
{
  "routes": {
    "<意图>": { "primary": "<模型>", "fallback": "<模型>" }
  }
}
```

### 技术栈

- **TypeScript 5** — strict 模式
- **Commander.js** — CLI 框架
- **better-sqlite3** — 会话与任务持久化
- **ora + chalk** — 终端输出美化
- **tsup** — ESM + CJS 双格式构建
- **Vitest** — 25 个测试，含单元测试与集成测试

### 许可证

MIT
