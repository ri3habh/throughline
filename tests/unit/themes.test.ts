import { describe, it, expect } from 'vitest'

const REQUIRED_VARS = [
  '--bg', '--surface', '--border',
  '--text-primary', '--text-muted', '--accent', '--accent-light',
]

const THEMES = ['ivory', 'mist', 'dusk']

describe('themes.css', () => {
  it('defines all required CSS variables for each theme', async () => {
    const fs = await import('fs')
    const css = fs.readFileSync('styles/themes.css', 'utf-8')
    for (const theme of THEMES) {
      for (const v of REQUIRED_VARS) {
        expect(css).toContain(`[data-theme="${theme}"]`)
        expect(css).toContain(v)
      }
    }
  })
})
