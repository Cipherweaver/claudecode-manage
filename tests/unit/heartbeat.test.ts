import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { HeartbeatMonitor } from '../../src/orchestrator/heartbeat.js'
import type { ModelProvider, ContextSnapshot } from '../../src/types.js'

function makeProvider(heartbeatResult: boolean): ModelProvider {
  return {
    name: 'test',
    execute: async (_p: string, _c: ContextSnapshot) => '',
    heartbeat: async () => heartbeatResult,
  }
}

describe('HeartbeatMonitor', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('emits dead when heartbeat returns false', async () => {
    const monitor = new HeartbeatMonitor()
    const provider = makeProvider(false)
    const deadIds: string[] = []
    monitor.on('dead', (id: string) => deadIds.push(id))

    monitor.start('task-1', provider)
    await vi.advanceTimersByTimeAsync(30_001)

    expect(deadIds).toContain('task-1')
    monitor.stopAll()
  })

  it('does not emit dead when heartbeat returns true', async () => {
    const monitor = new HeartbeatMonitor()
    const provider = makeProvider(true)
    const deadIds: string[] = []
    monitor.on('dead', (id: string) => deadIds.push(id))

    monitor.start('task-2', provider)
    await vi.advanceTimersByTimeAsync(30_001)

    expect(deadIds).not.toContain('task-2')
    monitor.stopAll()
  })

  it('stop prevents further dead events', async () => {
    const monitor = new HeartbeatMonitor()
    const provider = makeProvider(false)
    const deadIds: string[] = []
    monitor.on('dead', (id: string) => deadIds.push(id))

    monitor.start('task-3', provider)
    monitor.stop('task-3')
    await vi.advanceTimersByTimeAsync(30_001)

    expect(deadIds).not.toContain('task-3')
  })
})
