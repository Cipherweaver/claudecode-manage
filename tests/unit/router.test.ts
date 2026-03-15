import { describe, it, expect } from 'vitest'
import { Router } from '../../src/orchestrator/router.js'

describe('Router', () => {
  const router = new Router()

  it('routes FRONTEND to gemini', () => {
    expect(router.route('FRONTEND')).toBe('gemini')
  })

  it('routes BACKEND to codex', () => {
    expect(router.route('BACKEND')).toBe('codex')
  })

  it('routes REFACTOR to claude', () => {
    expect(router.route('REFACTOR')).toBe('claude')
  })

  it('routes DEBUG to claude', () => {
    expect(router.route('DEBUG')).toBe('claude')
  })

  it('routes CODE_GEN to codex', () => {
    expect(router.route('CODE_GEN')).toBe('codex')
  })

  it('routes DOCS to gemini', () => {
    expect(router.route('DOCS')).toBe('gemini')
  })

  it('getFallback FRONTEND returns claude', () => {
    expect(router.getFallback('FRONTEND')).toBe('claude')
  })

  it('getFallback BACKEND returns claude', () => {
    expect(router.getFallback('BACKEND')).toBe('claude')
  })
})
