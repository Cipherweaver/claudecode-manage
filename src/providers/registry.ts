import { readFileSync, existsSync } from 'fs'
import { fileURLToPath } from 'url'
import { join, dirname } from 'path'
import type { ModelProvider, Intent, RouteConfig } from '../types.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

function loadRoles(): RouteConfig {
  for (const rel of ['../config/roles.json', '../../config/roles.json']) {
    const p = join(__dirname, rel)
    if (existsSync(p)) return JSON.parse(readFileSync(p, 'utf-8')) as RouteConfig
  }
  throw new Error('roles.json not found')
}

export class ProviderRegistry {
  private providers = new Map<string, ModelProvider>()

  register(name: string, provider: ModelProvider): void {
    this.providers.set(name, provider)
  }

  get(name: string): ModelProvider | undefined {
    return this.providers.get(name)
  }

  getFallback(intent: Intent): ModelProvider | undefined {
    const roles = loadRoles()
    const route = roles.routes[intent]
    if (!route) return undefined
    return this.providers.get(route.fallback)
  }

  getAll(): Map<string, ModelProvider> {
    return this.providers
  }
}
