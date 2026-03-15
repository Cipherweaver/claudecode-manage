import { describe, it, expect } from 'vitest'
import { DAG } from '../../src/orchestrator/dag.js'
import type { Task } from '../../src/types.js'

function makeTask(id: string, deps: string[] = []): Task {
  return {
    id,
    description: `Task ${id}`,
    intent: 'CODE_GEN',
    priority: 0,
    status: 'PENDING',
    dependencies: deps,
    sessionId: 'session-1',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
}

describe('DAG', () => {
  it('returns tasks with no dependencies as ready', () => {
    const dag = new DAG()
    dag.addTask(makeTask('A'))
    dag.addTask(makeTask('B'))
    const ready = dag.getReadyTasks().map((t) => t.id)
    expect(ready).toContain('A')
    expect(ready).toContain('B')
  })

  it('does not return tasks with unmet dependencies', () => {
    const dag = new DAG()
    dag.addTask(makeTask('A'))
    dag.addTask(makeTask('B', ['A']))
    const ready = dag.getReadyTasks().map((t) => t.id)
    expect(ready).toContain('A')
    expect(ready).not.toContain('B')
  })

  it('unblocks dependent after markDone', () => {
    const dag = new DAG()
    dag.addTask(makeTask('A'))
    dag.addTask(makeTask('B', ['A']))
    dag.markDone('A')
    const ready = dag.getReadyTasks().map((t) => t.id)
    expect(ready).toContain('B')
  })

  it('markFailed sets status to FAILED', () => {
    const dag = new DAG()
    dag.addTask(makeTask('A'))
    dag.markFailed('A')
    expect(dag.getTask('A')?.status).toBe('FAILED')
  })

  it('does not return non-PENDING tasks as ready', () => {
    const dag = new DAG()
    dag.addTask(makeTask('A'))
    dag.markDone('A')
    const ready = dag.getReadyTasks().map((t) => t.id)
    expect(ready).not.toContain('A')
  })
})
