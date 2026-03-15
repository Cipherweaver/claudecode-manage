import { getLogsByTask, getTasksBySession } from '../db/store.js'

type HistoryItem = { role: 'user' | 'assistant'; content: string }

export function getHistory(sessionId: string, limit = 20): HistoryItem[] {
  const tasks = getTasksBySession(sessionId).slice(0, limit)
  const items: HistoryItem[] = []
  for (const task of tasks) {
    items.push({ role: 'user', content: task.description })
    const logs = getLogsByTask(task.id)
    if (logs.length > 0 && logs[0].response) {
      items.push({ role: 'assistant', content: logs[0].response })
    }
  }
  return items
}

export function compressHistory(history: HistoryItem[]): HistoryItem[] {
  if (history.length <= 10) return history
  const recent = history.slice(-5)
  const summary: HistoryItem = {
    role: 'assistant',
    content: `[Summary of ${history.length - 5} earlier messages omitted]`,
  }
  return [summary, ...recent]
}
