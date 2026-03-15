import { v4 as uuidv4 } from 'uuid'
import { createSession, getSession, updateSessionActive } from '../db/store.js'
import type { Session } from '../types.js'

export class SessionManager {
  private activeSessionId: string | null = null

  createSession(): Session {
    const id = uuidv4()
    const session = createSession(id)
    this.activeSessionId = id
    return session
  }

  getOrCreate(id?: string): Session {
    if (id) {
      const existing = getSession(id)
      if (existing) {
        this.activeSessionId = id
        updateSessionActive(id)
        return existing
      }
    }
    return this.createSession()
  }

  getCurrentSessionId(): string | null {
    return this.activeSessionId
  }
}
