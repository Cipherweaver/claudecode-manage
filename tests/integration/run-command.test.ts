import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ProviderRegistry } from '../../src/providers/registry.js'
import { Router } from '../../src/orchestrator/router.js'
import { executeWithRetry } from '../../src/orchestrator/retry.js'
import type { Task, ContextSnapshot } from '../../src/types.js'

// Mock provider for integration tests
function makeProvider(name: string, response: string) {
  return {
    name,
    execute: vi.fn().mockResolvedValue(response),
    heartbeat: vi.fn().mockResolvedValue(true),
  }
}

function makeTask(intent: Task['intent']): Task {
  return {
    id: 'test-task-1',
    description: 'test task',
    intent,
    priority: 0,
    status: 'RUNNING',
    dependencies: [],
    sessionId: 'test-session-1',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
}

const mockContext: ContextSnapshot = {
  sessionId: 'test-session-1',
  diff: '',
  intent: 'CODE_GEN',
  history: [],
}

describe('Router + Registry integration', () => {
  it('routes REFACTOR intent to claude provider', () => {
    const router = new Router()
    const registry = new ProviderRegistry()
    const claude = makeProvider('claude', 'refactored code')
    const gemini = makeProvider('gemini', 'gemini result')
    registry.register('claude', claude)
    registry.register('gemini', gemini)

    const providerName = router.route('REFACTOR')
    expect(providerName).toBe('claude')

    const provider = registry.get(providerName)
    expect(provider).toBeDefined()
    expect(provider!.name).toBe('claude')
  })

  it('routes FRONTEND intent to gemini provider', () => {
    const router = new Router()
    const registry = new ProviderRegistry()
    registry.register('claude', makeProvider('claude', ''))
    registry.register('gemini', makeProvider('gemini', 'ui result'))

    const providerName = router.route('FRONTEND')
    expect(providerName).toBe('gemini')
    expect(registry.get(providerName)!.name).toBe('gemini')
  })
})

describe('executeWithRetry integration', () => {
  it('returns result from primary provider on success', async () => {
    const router = new Router()
    const registry = new ProviderRegistry()
    registry.register('claude', makeProvider('claude', 'success output'))
    registry.register('gemini', makeProvider('gemini', 'fallback'))

    const task = makeTask('REFACTOR')
    const result = await executeWithRetry(task, mockContext, registry, router)
    expect(result).toBe('success output')
  })

  it('falls back to fallback provider when primary fails twice', async () => {
    const router = new Router()
    const registry = new ProviderRegistry()

    const claudeMock = {
      name: 'claude',
      execute: vi.fn().mockRejectedValue(new Error('claude unavailable')),
      heartbeat: vi.fn().mockResolvedValue(false),
    }
    const codexMock = makeProvider('codex', 'fallback succeeded')

    registry.register('claude', claudeMock)
    registry.register('codex', codexMock)

    const task = makeTask('REFACTOR')
    // REFACTOR primary=claude, fallback=codex
    const result = await executeWithRetry(task, mockContext, registry, router)
    expect(result).toBe('fallback succeeded')
  }, 30_000)

  it('throws when both primary and fallback fail', async () => {
    const router = new Router()
    const registry = new ProviderRegistry()

    const failMock = {
      name: 'fail',
      execute: vi.fn().mockRejectedValue(new Error('unavailable')),
      heartbeat: vi.fn().mockResolvedValue(false),
    }

    // REFACTOR primary=claude, fallback=codex
    registry.register('claude', failMock)
    registry.register('codex', failMock)

    const task = makeTask('REFACTOR')
    await expect(executeWithRetry(task, mockContext, registry, router)).rejects.toThrow()
  }, 30_000)
})

describe('ProviderRegistry', () => {
  it('returns undefined for unknown provider', () => {
    const registry = new ProviderRegistry()
    expect(registry.get('unknown')).toBeUndefined()
  })

  it('lists registered provider names', () => {
    const registry = new ProviderRegistry()
    registry.register('claude', makeProvider('claude', ''))
    registry.register('gemini', makeProvider('gemini', ''))
    const all = registry.getAll()
    expect([...all.keys()]).toContain('claude')
    expect([...all.keys()]).toContain('gemini')
  })
})
