import type { ModelProvider, ContextSnapshot } from '../types.js'

export abstract class BaseProvider implements ModelProvider {
  abstract name: string
  abstract execute(prompt: string, context: ContextSnapshot): Promise<string>
  abstract heartbeat(): Promise<boolean>
}

export type { ModelProvider }
