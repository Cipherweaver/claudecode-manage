# ClaudeCode-Manage — 多模型分工协作工具 实施计划

> 汇集 8 个多模型协作项目的最佳实践，构建统一的 AI 模型分工协作 npm 包

---

## 项目概述

| 字段 | 内容 |
|------|------|
| 项目名称 | ClaudeCode-Manage |
| 发布形式 | npm 包，`npx ClaudeCode-Manage` 一键使用 |
| 核心价值 | 统一 Claude / Gemini / Codex 分工协作，意图路由到最擅长的模型 |
| MVP 工期 | ~10 人天 |
| 目标用户 | 使用 Claude Code CLI 的开发者 |

---

## 架构设计

### 四层架构

```
┌──────────────────────────────────────────────────────────┐
│  Layer 1: 接入层 (Interface Layer)                        │
│  CLI (MVP) │ Hook (v2) │ MCP Server (v3)                 │
├──────────────────────────────────────────────────────────┤
│  Layer 2: 编排层 (Orchestration Layer)                    │
│  DAG 状态机 │ 意图路由 │ 重试策略 │ 心跳监控              │
├──────────────────────────────────────────────────────────┤
│  Layer 3: 上下文层 (Context Layer)                        │
│  SESSION_ID │ git diff │ 增量同步 │ 历史压缩              │
├──────────────────────────────────────────────────────────┤
│  Layer 4: 模型适配层 (Model Adapter Layer)                │
│  ClaudeProvider │ GeminiProvider │ CodexProvider         │
└──────────────────────────────────────────────────────────┘
```

### 核心类型定义

```typescript
interface Task {
  id: string
  description: string
  intent: 'CODE_GEN' | 'REFACTOR' | 'DEBUG' | 'DOCS' | 'FRONTEND' | 'BACKEND'
  priority: number
  status: 'PENDING' | 'RUNNING' | 'DONE' | 'FAILED'
  dependencies: string[]
  sessionId: string
}

interface ModelProvider {
  name: string
  execute(prompt: string, context: ContextSnapshot): Promise<string>
  heartbeat(): Promise<boolean>
}

interface ContextSnapshot {
  sessionId: string
  diff: string
  intent: string
  history: Array<{ role: 'user' | 'assistant'; content: string }>
}
```

### 路由规则 (config/roles.json)

```json
{
  "routes": {
    "FRONTEND": { "primary": "gemini",  "fallback": "claude" },
    "BACKEND":  { "primary": "codex",   "fallback": "claude" },
    "REFACTOR": { "primary": "claude",  "fallback": "codex"  },
    "DEBUG":    { "primary": "claude",  "fallback": "gemini" },
    "CODE_GEN": { "primary": "codex",   "fallback": "gemini" },
    "DOCS":     { "primary": "gemini",  "fallback": "claude" }
  }
}
```

---

## 技术栈

| 组件 | 选择 | 理由 |
|------|------|------|
| 语言 | TypeScript 5.x | 类型安全，IDE 友好 |
| 运行时 | Node.js 18+ | LTS，原生 fetch |
| 数据库 | SQLite (better-sqlite3) | 轻量，无需服务器，零配置 |
| CLI 框架 | Commander.js | 成熟稳定，文档完善 |
| 测试 | Vitest | 快速，ESM 原生支持 |
| 构建 | tsup | 零配置，ESM+CJS 双输出 |
| 包管理 | pnpm | 快速，节省磁盘空间 |

---

## 项目结构

```
ClaudeCode-Manage/
├── src/
│   ├── cli/                        # Layer 1: 接入层
│   │   ├── index.ts                # CLI 入口，Commander 配置
│   │   ├── commands/
│   │   │   ├── run.ts              # ClaudeCode-Manage run "<task>"
│   │   │   ├── status.ts           # ClaudeCode-Manage status [session-id]
│   │   │   └── config.ts           # ClaudeCode-Manage config set/get
│   │   └── output.ts               # 输出格式化（spinner, 颜色）
│   ├── orchestrator/               # Layer 2: 编排层
│   │   ├── dag.ts                  # DAG 状态机（依赖关系）
│   │   ├── router.ts               # 意图路由（读 roles.json）
│   │   ├── retry.ts                # 重试策略（同模型→备用→报错）
│   │   └── heartbeat.ts            # 心跳监控（30s 间隔，60s 超时）
│   ├── context/                    # Layer 3: 上下文层
│   │   ├── session.ts              # SESSION_ID 创建/恢复
│   │   ├── snapshot.ts             # ContextSnapshot 构建
│   │   ├── git.ts                  # git diff 获取
│   │   └── history.ts              # 历史压缩（超 10 条摘要化）
│   ├── providers/                  # Layer 4: 模型适配层
│   │   ├── base.ts                 # ModelProvider 接口定义
│   │   ├── claude.ts               # Claude 适配器
│   │   ├── gemini.ts               # Gemini 适配器
│   │   ├── codex.ts                # Codex 适配器
│   │   └── registry.ts             # Provider 注册表
│   ├── db/                         # 数据持久化
│   │   ├── schema.ts               # SQLite 表结构
│   │   └── store.ts                # 数据访问层（CRUD）
│   └── types.ts                    # 全局类型定义
├── config/
│   └── roles.json                  # 路由规则配置
├── tests/
│   ├── unit/                       # 单元测试
│   └── integration/                # 集成测试
├── .github/
│   └── workflows/
│       └── ci.yml                  # GitHub Actions CI
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── vitest.config.ts
└── README.md
```

---

## 实施阶段

### Phase 1: 项目基础 (Day 1-2)

**目标**: 可运行的空壳项目，构建系统就绪

**任务清单**:
- [ ] 初始化 pnpm 项目，配置 `package.json`（bin 字段、files 字段）
- [ ] 配置 TypeScript（`tsconfig.json`，strict 模式）
- [ ] 配置 tsup 构建（ESM + CJS 双输出，sourcemap）
- [ ] 配置 Vitest 测试框架
- [ ] 实现基础 CLI 框架（Commander.js，`--version`，`--help`）
- [ ] 配置 SQLite schema（tasks、sessions、logs 三张表）
- [ ] 编写 Phase 1 单元测试

**验收标准**:
- `pnpm build` 成功，`dist/` 目录生成
- `pnpm test` 通过
- `node dist/cli/index.js --version` 输出 `0.1.0`

---

### Phase 2: 模型适配层 (Day 3-4)

**目标**: 三个 Provider 可用，统一接口，心跳就绪

**任务清单**:
- [ ] 定义 `ModelProvider` 接口（`src/providers/base.ts`）
- [ ] 实现 `ClaudeProvider`（调用 `claude` CLI subprocess）
- [ ] 实现 `GeminiProvider`（调用 `gemini` CLI subprocess）
- [ ] 实现 `CodexProvider`（调用 `codex` CLI subprocess）
- [ ] 实现 `ProviderRegistry`（注册/获取/列举 Provider）
- [ ] 实现 `HeartbeatMonitor`（30s 间隔，60s 超时触发 dead 事件）
- [ ] 编写 Provider mock 测试（不依赖真实 CLI）

**心跳机制**:
```typescript
// 30s 心跳，60s 无响应 = dead
class HeartbeatMonitor extends EventEmitter {
  start(id: string, provider: ModelProvider) {
    const timer = setInterval(async () => {
      const alive = await Promise.race([
        provider.heartbeat(),
        new Promise<false>(r => setTimeout(() => r(false), 60_000))
      ])
      if (!alive) this.emit('dead', id)
    }, 30_000)
    this.timers.set(id, timer)
  }
}
```

**验收标准**:
- 三个 Provider mock 调用成功
- 心跳超时正确触发 `dead` 事件
- `ProviderRegistry.get('claude')` 返回正确实例

---

### Phase 3: 上下文管理层 (Day 5-6)

**目标**: SESSION_ID 跨调用持久化，增量上下文同步

**任务清单**:
- [ ] 实现 `SessionManager`（UUID 生成，SQLite 持久化）
- [ ] 实现 `GitContextProvider`（`git diff HEAD` 获取变更）
- [ ] 实现 `ContextSnapshot` 构建器（组合 diff + history + intent）
- [ ] 实现历史压缩（超过 10 条时调用模型生成摘要）
- [ ] 实现 `--session <id>` CLI 参数（恢复已有会话）
- [ ] 编写上下文层测试

**增量同步策略**:
```typescript
async function buildSnapshot(sessionId: string): Promise<ContextSnapshot> {
  const diff = await getGitDiff()                    // git diff HEAD（截断 > 4000 chars）
  const history = await getHistory(sessionId, 10)    // 最近 10 条对话
  const intent = detectIntent(diff)                  // 从 diff 关键词推断意图
  return { sessionId, diff, intent, history }
}
```

**验收标准**:
- SESSION_ID 跨进程持久化（写入 SQLite）
- git diff 正确获取，超长时截断
- 历史超过 10 条时自动压缩为摘要

---

### Phase 4: 编排层 (Day 7-8)

**目标**: 意图路由 + 重试策略 + 断路器

**任务清单**:
- [ ] 实现意图检测（关键词规则匹配，可扩展）
- [ ] 实现 `Router`（读取 `config/roles.json`，路由到 Provider）
- [ ] 实现重试策略（同模型 5s 等待 → 备用模型 10s 等待 → 抛错）
- [ ] 实现简单 DAG（任务依赖关系，顺序/并行执行）
- [ ] 实现断路器（closed → open → half-open 三态）
- [ ] 编写编排层测试

**重试策略**:
```typescript
async function executeWithRetry(task: Task, context: ContextSnapshot) {
  const primary = registry.get(router.route(task.intent))
  try {
    return await primary.execute(task.description, context)
  } catch {
    await sleep(5_000)
    try {
      return await primary.execute(task.description, context)   // 同模型重试
    } catch {
      await sleep(10_000)
      const fallback = registry.getFallback(task.intent)
      return await fallback.execute(task.description, context)  // 备用模型
    }
  }
}
```

**验收标准**:
- 意图正确路由（REFACTOR → claude，FRONTEND → gemini 等）
- 重试策略按预期执行（mock 模拟失败场景）
- 断路器状态机正确转换

---

### Phase 5: CLI 接入层完善 (Day 9)

**目标**: 完整 CLI 体验，端到端可用

**任务清单**:
- [ ] 实现 `ClaudeCode-Manage run "<task>"` 完整流程（意图检测→路由→执行→输出）
- [ ] 实现 `ClaudeCode-Manage status [session-id]` 查看任务历史
- [ ] 实现 `ClaudeCode-Manage config set <key> <value>` 配置管理
- [ ] 实现进度输出（ora spinner + 实时日志）
- [ ] 实现 `--model <name>` 手动指定模型（覆盖路由）
- [ ] 实现错误友好提示（模型不可用、超时等）
- [ ] 编写 CLI 集成测试

**CLI 使用示例**:
```bash
$ ClaudeCode-Manage run "重构 auth 模块的错误处理"
[ClaudeCode-Manage] 检测意图: REFACTOR → 路由到 claude
[ClaudeCode-Manage] SESSION: sess_a1b2c3
[ClaudeCode-Manage] 正在执行... ████████░░ 80%
[ClaudeCode-Manage] 完成 ✓ (12.3s)

$ ClaudeCode-Manage run "实现用户登录页面" --model gemini
[ClaudeCode-Manage] 手动指定: gemini（跳过路由）
[ClaudeCode-Manage] SESSION: sess_d4e5f6
[ClaudeCode-Manage] 正在执行...

$ ClaudeCode-Manage status sess_a1b2c3
SESSION:  sess_a1b2c3
任务:     重构 auth 模块的错误处理
意图:     REFACTOR
模型:     claude
状态:     DONE ✓
耗时:     12.3s
时间:     2026-03-13 14:30:00
```

**验收标准**:
- `ClaudeCode-Manage run` 端到端流程完整
- 进度实时显示，不阻塞终端
- 错误信息清晰，包含恢复建议

---

### Phase 6: 测试与发布 (Day 10)

**目标**: 测试覆盖 + npm 发布就绪 + GitHub 仓库

**任务清单**:
- [ ] 补充集成测试（端到端流程，mock 所有外部 CLI）
- [ ] 配置 GitHub Actions CI（push/PR 自动测试）
- [ ] 编写完整 README.md（安装、快速开始、配置、API）
- [ ] 配置 `.npmignore`，确保发布包干净
- [ ] 测试 `npx ClaudeCode-Manage --version` 一键使用
- [ ] 初始化 GitHub 仓库，推送代码
- [ ] 打 `v0.1.0` tag，发布到 npm

**package.json 关键配置**:
```json
{
  "name": "ClaudeCode-Manage",
  "version": "0.1.0",
  "description": "Multi-model AI collaboration CLI — route tasks to Claude, Gemini, or Codex",
  "bin": { "ClaudeCode-Manage": "./dist/cli/index.js" },
  "files": ["dist", "config", "README.md"],
  "engines": { "node": ">=18" },
  "keywords": ["ai", "claude", "gemini", "codex", "multi-model", "cli"]
}
```

**验收标准**:
- 测试覆盖率 > 70%
- `npx ClaudeCode-Manage --version` 输出 `0.1.0`
- GitHub 仓库公开，README 完整
- npm 包发布成功（或 dry-run 通过）

---

## 风险与缓解

| 风险 | 概率 | 影响 | 缓解策略 |
|------|------|------|---------|
| 模型 CLI 不稳定 / 超时 | 高 | 高 | 心跳 + 断路器 + 备用模型自动切换 |
| 上下文过长超出限制 | 中 | 中 | git diff 截断 4000 chars + 历史压缩 |
| 意图识别不准确 | 中 | 低 | `--model` 手动覆盖，用户始终有控制权 |
| npm 包名 `ClaudeCode-Manage` 已被占用 | 低 | 中 | 备用名：`@username/ClaudeCode-Manage` 或 `poly-dev-cli` |
| Windows 路径兼容性 | 中 | 中 | 使用 `path.join`，避免硬编码斜杠 |

---

## 里程碑

| 里程碑 | 完成时间 | 交付物 |
|--------|---------|--------|
| M1: 基础可运行 | Day 2 | CLI 框架 + 构建系统 + SQLite schema |
| M2: 模型可调用 | Day 4 | 三个 Provider + 心跳监控 |
| M3: 上下文可追踪 | Day 6 | SESSION_ID + git diff + 历史压缩 |
| M4: 路由可用 | Day 8 | 意图路由 + 重试 + 断路器 |
| M5: MVP 完成 | Day 10 | 完整 CLI + 测试 + npm 发布 |

---

## 后续版本规划

| 版本 | 新增功能 |
|------|---------|
| v0.2 | Hook 接入层（Claude Code hooks 集成） |
| v0.3 | MCP Server 接入层（标准 JSON-RPC） |
| v0.4 | Web UI 任务看板 |
| v1.0 | 插件系统（自定义 Provider） |
