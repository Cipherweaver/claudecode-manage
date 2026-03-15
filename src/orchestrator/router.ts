import { readFileSync, existsSync } from 'fs'
import { fileURLToPath } from 'url'
import { join, dirname } from 'path'
import type { Intent, RouteConfig } from '../types.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

function findRolesPath(): string {
  // dist/index.js → ../config; src/orchestrator/router.ts → ../../config
  for (const rel of ['../config/roles.json', '../../config/roles.json']) {
    const p = join(__dirname, rel)
    if (existsSync(p)) return p
  }
  throw new Error('roles.json not found')
}

export class Router {
  private config: RouteConfig

  constructor() {
    this.config = JSON.parse(readFileSync(findRolesPath(), 'utf-8')) as RouteConfig
  }

  route(intent: Intent): string {
    return this.config.routes[intent]?.primary ?? 'claude'
  }

  getFallback(intent: Intent): string {
    return this.config.routes[intent]?.fallback ?? 'gemini'
  }
}
