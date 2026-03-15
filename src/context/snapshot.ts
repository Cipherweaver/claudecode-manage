import { getGitDiff } from './git.js'
import { getHistory, compressHistory } from './history.js'
import type { ContextSnapshot, Intent } from '../types.js'

export function buildSnapshot(sessionId: string, intent: Intent): ContextSnapshot {
  const diff = getGitDiff()
  const rawHistory = getHistory(sessionId)
  const history = compressHistory(rawHistory)
  return { sessionId, diff, intent, history }
}
