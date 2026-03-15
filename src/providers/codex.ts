import { spawn } from 'child_process'
import { BaseProvider } from './base.js'
import type { ContextSnapshot } from '../types.js'

export class CodexProvider extends BaseProvider {
  name = 'codex'

  execute(prompt: string, context: ContextSnapshot): Promise<string> {
    return new Promise((resolve, reject) => {
      const fullPrompt = buildPrompt(prompt, context)
      // Write prompt via stdin; codex exec reads from stdin when no positional arg is given
      const proc = spawn('codex', ['exec', '--dangerously-bypass-approvals-and-sandbox'], { stdio: ['pipe', 'pipe', 'pipe'], shell: true })
      let stdout = ''
      let stderr = ''
      proc.stdout.on('data', (d: Buffer) => { stdout += d.toString() })
      proc.stderr.on('data', (d: Buffer) => { stderr += d.toString() })
      proc.on('close', (code) => {
        if (code === 0) resolve(stdout.trim())
        else reject(new Error(`codex exited ${code}: ${stderr.trim()}`))
      })
      proc.on('error', reject)
      proc.stdin.write(fullPrompt)
      proc.stdin.end()
    })
  }

  heartbeat(): Promise<boolean> {
    return new Promise((resolve) => {
      const proc = spawn('codex', ['--version'], { stdio: 'ignore', shell: true })
      proc.on('close', (code) => resolve(code === 0))
      proc.on('error', () => resolve(false))
    })
  }
}

function buildPrompt(prompt: string, context: ContextSnapshot): string {
  const parts: string[] = []
  if (context.diff) parts.push(`Git diff:\n${context.diff}`)
  if (context.history.length > 0) {
    parts.push('History:\n' + context.history.map((h) => `${h.role}: ${h.content}`).join('\n'))
  }
  parts.push(prompt)
  return parts.join('\n\n')
}
