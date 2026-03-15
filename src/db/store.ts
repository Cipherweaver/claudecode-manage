import { getDb } from './schema.js'
import type { Session, Task, ExecutionLog, TaskStatus } from '../types.js'

// Sessions
export function createSession(id: string): Session {
  const db = getDb()
  const now = Date.now()
  db.prepare(
    'INSERT INTO sessions (id, created_at, last_active) VALUES (?, ?, ?)'
  ).run(id, now, now)
  return { id, createdAt: now, lastActiveAt: now }
}

export function getSession(id: string): Session | undefined {
  const db = getDb()
  const row = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id) as
    | { id: string; created_at: number; last_active: number }
    | undefined
  if (!row) return undefined
  return { id: row.id, createdAt: row.created_at, lastActiveAt: row.last_active }
}

export function updateSessionActive(id: string): void {
  const db = getDb()
  db.prepare('UPDATE sessions SET last_active = ? WHERE id = ?').run(Date.now(), id)
}

// Tasks
export function createTask(task: Task): Task {
  const db = getDb()
  db.prepare(
    `INSERT INTO tasks (id, description, intent, priority, status, dependencies, session_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    task.id,
    task.description,
    task.intent,
    task.priority,
    task.status,
    JSON.stringify(task.dependencies),
    task.sessionId,
    task.createdAt,
    task.updatedAt
  )
  return task
}

export function getTask(id: string): Task | undefined {
  const db = getDb()
  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined
  if (!row) return undefined
  return rowToTask(row)
}

export function updateTaskStatus(id: string, status: TaskStatus): void {
  const db = getDb()
  db.prepare('UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?').run(
    status,
    Date.now(),
    id
  )
}

export function getTasksBySession(sessionId: string): Task[] {
  const db = getDb()
  const rows = db
    .prepare('SELECT * FROM tasks WHERE session_id = ? ORDER BY created_at DESC')
    .all(sessionId) as Record<string, unknown>[]
  return rows.map(rowToTask)
}

function rowToTask(row: Record<string, unknown>): Task {
  return {
    id: row.id as string,
    description: row.description as string,
    intent: row.intent as Task['intent'],
    priority: row.priority as number,
    status: row.status as TaskStatus,
    dependencies: JSON.parse(row.dependencies as string) as string[],
    sessionId: row.session_id as string,
    createdAt: row.created_at as number,
    updatedAt: row.updated_at as number,
  }
}

// Logs
export function createLog(log: ExecutionLog): ExecutionLog {
  const db = getDb()
  db.prepare(
    `INSERT INTO execution_logs (id, task_id, session_id, provider, prompt, response, duration_ms, success, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    log.id,
    log.taskId,
    log.sessionId,
    log.provider,
    log.prompt,
    log.response,
    log.durationMs,
    log.success ? 1 : 0,
    log.createdAt
  )
  return log
}

export function getLogsByTask(taskId: string): ExecutionLog[] {
  const db = getDb()
  const rows = db
    .prepare('SELECT * FROM execution_logs WHERE task_id = ? ORDER BY created_at DESC')
    .all(taskId) as Record<string, unknown>[]
  return rows.map((row) => ({
    id: row.id as string,
    taskId: row.task_id as string,
    sessionId: row.session_id as string,
    provider: row.provider as string,
    prompt: row.prompt as string,
    response: row.response as string,
    durationMs: row.duration_ms as number,
    success: (row.success as number) === 1,
    createdAt: row.created_at as number,
  }))
}
