import { EventEmitter } from 'events'
import type { ModelProvider } from '../types.js'

const INTERVAL_MS = 30_000
const TIMEOUT_MS = 60_000

export class HeartbeatMonitor extends EventEmitter {
  private timers = new Map<string, ReturnType<typeof setInterval>>()

  start(id: string, provider: ModelProvider): void {
    if (this.timers.has(id)) return

    const timer = setInterval(async () => {
      try {
        const alive = await Promise.race([
          provider.heartbeat(),
          new Promise<boolean>((resolve) => setTimeout(() => resolve(false), TIMEOUT_MS)),
        ])
        if (!alive) {
          this.emit('dead', id, provider.name)
          this.stop(id)
        }
      } catch {
        this.emit('dead', id, provider.name)
        this.stop(id)
      }
    }, INTERVAL_MS)

    this.timers.set(id, timer)
  }

  stop(id: string): void {
    const timer = this.timers.get(id)
    if (timer) {
      clearInterval(timer)
      this.timers.delete(id)
    }
  }

  stopAll(): void {
    for (const id of this.timers.keys()) {
      this.stop(id)
    }
  }
}
