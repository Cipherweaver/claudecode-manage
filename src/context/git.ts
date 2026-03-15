import { execSync } from 'child_process'

const MAX_DIFF_CHARS = 4000

export function getGitDiff(): string {
  try {
    const diff = execSync('git diff HEAD', { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] })
    return diff.slice(0, MAX_DIFF_CHARS)
  } catch {
    return ''
  }
}
