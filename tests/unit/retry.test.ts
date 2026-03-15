import { describe, it, expect, vi } from 'vitest'
import { executeWithRetry } from '../../src/orchestrator/retry.js'
import { ProviderRegistry } from '../../src/providers/registry.js'
import { Router } from '../../src/orchestrator/router.js'
import type { Task, ContextSnapshot, ModelProvider } from '../../src/types.js'

vi.mock('../../src/orchestrator/retry.js', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/orchestrator/retry.js')>()
  // Patch sleep to be instant in tests
  return mod
})

// Override sleep by mocking timers
vi.useFakeTimers()

function makeTask(): Task {
  return {
    id: 'task-1',
    description: 'test task',
    intent: 'CODE_GEN',
    priority: 0,
    status: 'PENDING',
    dependencies: [],
    sessionId: 'session-1',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
}

const fakeContext: ContextSnapshot = {
  sessionId: 'session-1',
  diff: '',
  intent: 'CODE_GEN',
  history: [],
}

describe('executeWithRetry', () => {
  it('succeeds on fallback after primary fails twice', async () => {
    const registry = new ProviderRegistry()
    const router = new Router()

    let primaryCalls = 0
    const primary: ModelProvider = {
      name: 'codex',
      execute: async () => {
        primaryCalls++
        throw new Error('primary failed')
      },
      heartbeat: async () => false,
    }

    const fallback: ModelProvider = {
      name: 'gemini',
      execute: async () => 'fallback response',
      heartbeat: async () => true,
    }

    registry.register('codex', primary)
    registry.register('gemini', fallback)

    const promise = executeWithRetry(makeTask(), fakeContext, registry, router)
    // Advance through the sleep delays
    await vi.runAllTimersAsync()
    const result = await promise

    expect(result).toBe('fallback response')
    expect(primaryCalls).toBe(2)
  })

  it('throws when all providers fail', async () => {
    const registry = new ProviderRegistry()
    const router = new Router()

    const failing: ModelProvider = {
      name: 'codex',
      execute: async () => { throw new Error('fail') },
      heartbeat: async () => false,
    }
    const failingFallback: ModelProvider = {
      name: 'gemini',
      execute: async () => { throw new Error('fallback fail') },
      heartbeat: async () => false,
    }

    registry.register('codex', failing)
    registry.register('gemini', failingFallback)

    let caughtError: unknown
    const promise = executeWithRetry(makeTask(), fakeContext, registry, router).catch((e) => {
      caughtError = e
    })
    await vi.runAllTimersAsync()
    await promise
    expect(caughtError).toBeInstanceOf(Error)
  })
})
