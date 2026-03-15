// Global type definitions for polydev

export type Intent =
  | 'CODE_GEN'
  | 'REFACTOR'
  | 'DEBUG'
  | 'DOCS'
  | 'FRONTEND'
  | 'BACKEND'

export type TaskStatus = 'PENDING' | 'RUNNING' | 'DONE' | 'FAILED'

export interface Task {
  id: string
  description: string
  intent: Intent
  priority: number
  status: TaskStatus
  dependencies: string[]
  sessionId: string
  createdAt: number
  updatedAt: number
}

export interface ContextSnapshot {
  sessionId: string
  diff: string
  intent: Intent
  history: Array<{ role: 'user' | 'assistant'; content: string }>
}

export interface ModelProvider {
  name: string
  execute(prompt: string, context: ContextSnapshot): Promise<string>
  heartbeat(): Promise<boolean>
}

export interface RouteConfig {
  routes: Record<Intent, { primary: string; fallback: string }>
}

export interface Session {
  id: string
  createdAt: number
  lastActiveAt: number
}

export interface ExecutionLog {
  id: string
  taskId: string
  sessionId: string
  provider: string
  prompt: string
  response: string
  durationMs: number
  success: boolean
  createdAt: number
}
