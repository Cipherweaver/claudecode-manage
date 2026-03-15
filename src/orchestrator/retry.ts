import type { Task, ContextSnapshot } from '../types.js'
import type { ProviderRegistry } from '../providers/registry.js'
import type { Router } from './router.js'

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function executeWithRetry(
  task: Task,
  context: ContextSnapshot,
  registry: ProviderRegistry,
  router: Router
): Promise<string> {
  const primaryName = router.route(task.intent)
  const fallbackName = router.getFallback(task.intent)
  const primary = registry.get(primaryName)
  const fallback = registry.get(fallbackName)

  // Attempt 1: primary
  if (primary) {
    try {
      return await primary.execute(task.description, context)
    } catch {
      // fall through
    }
  }

  // Attempt 2: retry primary after 5s
  await sleep(5_000)
  if (primary) {
    try {
      return await primary.execute(task.description, context)
    } catch {
      // fall through
    }
  }

  // Attempt 3: fallback after 10s
  await sleep(10_000)
  if (fallback) {
    try {
      return await fallback.execute(task.description, context)
    } catch (err) {
      throw new Error(
        `All providers failed for intent ${task.intent}. Last error: ${String(err)}`
      )
    }
  }

  throw new Error(`No providers available for intent ${task.intent}`)
}
