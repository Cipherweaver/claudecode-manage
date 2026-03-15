import { Command } from 'commander'
import { v4 as uuidv4 } from 'uuid'
import { SessionManager } from '../../context/session.js'
import { buildSnapshot } from '../../context/snapshot.js'
import { Router } from '../../orchestrator/router.js'
import { ProviderRegistry } from '../../providers/registry.js'
import { ClaudeProvider } from '../../providers/claude.js'
import { GeminiProvider } from '../../providers/gemini.js'
import { CodexProvider } from '../../providers/codex.js'
import { executeWithRetry } from '../../orchestrator/retry.js'
import { createTask, updateTaskStatus, createLog } from '../../db/store.js'
import { spinner, success, error } from '../output.js'
import type { Intent, Task } from '../../types.js'

const INTENT_KEYWORDS: Array<[Intent, string[]]> = [
  ['FRONTEND', ['ui', 'component', 'style', 'css', 'html', 'react', 'vue', 'frontend', '\u754c\u9762', '\u524d\u7aef']],
  ['BACKEND', ['api', 'server', 'database', 'endpoint', 'route', 'backend', '\u540e\u7aef', '\u63a5\u53e3']],
  ['REFACTOR', ['refactor', 'clean', 'restructure', '\u91cd\u6784', '\u4f18\u5316']],
  ['DEBUG', ['debug', 'fix', 'error', 'bug', 'crash', '\u8c03\u8bd5', '\u4fee\u590d']],
  ['DOCS', ['doc', 'readme', 'comment', '\u6587\u6863', '\u6ce8\u91ca']],
  ['CODE_GEN', ['implement', 'create', 'generate', 'add', '\u5b9e\u73b0', '\u751f\u6210']],
]

function detectIntent(description: string): Intent {
  const lower = description.toLowerCase()
  for (const [intent, keywords] of INTENT_KEYWORDS) {
    if (keywords.some((kw) => lower.includes(kw))) return intent
  }
  return 'CODE_GEN'
}

function buildRegistry(): ProviderRegistry {
  const registry = new ProviderRegistry()
  registry.register('claude', new ClaudeProvider())
  registry.register('gemini', new GeminiProvider())
  registry.register('codex', new CodexProvider())
  return registry
}

export function registerRunCommand(program: Command): void {
  program
    .command('run <description>')
    .description('Run a task with AI assistance')
    .option('--model <name>', 'Override model selection')
    .option('--session <id>', 'Resume an existing session')
    .action(async (description: string, opts: { model?: string; session?: string }) => {
      const spin = spinner('Initializing...')
      try {
        const sessionMgr = new SessionManager()
        const session = sessionMgr.getOrCreate(opts.session)

        const intent = detectIntent(description)
        const context = buildSnapshot(session.id, intent)

        const router = new Router()
        const registry = buildRegistry()

        const providerName = opts.model ?? router.route(intent)

        const task: Task = {
          id: uuidv4(),
          description,
          intent,
          priority: 0,
          status: 'RUNNING',
          dependencies: [],
          sessionId: session.id,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }

        createTask(task)
        spin.text = `Running with ${providerName}...`

        const start = Date.now()
        let response = ''
        let taskSuccess = false

        try {
          if (opts.model) {
            const provider = registry.get(opts.model)
            if (!provider) throw new Error(`Unknown model: ${opts.model}`)
            response = await provider.execute(description, context)
          } else {
            response = await executeWithRetry(task, context, registry, router)
          }
          taskSuccess = true
          updateTaskStatus(task.id, 'DONE')
        } catch (err) {
          updateTaskStatus(task.id, 'FAILED')
          throw err
        }

        createLog({
          id: uuidv4(),
          taskId: task.id,
          sessionId: session.id,
          provider: providerName,
          prompt: description,
          response,
          durationMs: Date.now() - start,
          success: taskSuccess,
          createdAt: Date.now(),
        })

        spin.stop()
        success(`Done (session: ${session.id})`)
        console.log('\n' + response)
      } catch (err) {
        spin.stop()
        error(String(err))
        process.exit(1)
      }
    })
}
