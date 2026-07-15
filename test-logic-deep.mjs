import fs from 'fs'

const REQUIRED_VARS = [
  '--bg', '--surface', '--border',
  '--text-primary', '--text-muted', '--accent', '--accent-light',
]

const THEMES = ['ivory', 'mist', 'dusk']

const css = fs.readFileSync('styles/themes.css', 'utf-8')

console.log('=== Understanding the Test ===\n')
console.log('The test does:')
console.log('  for (const theme of THEMES)')
console.log('    for (const v of REQUIRED_VARS)')
console.log('      expect(css).toContain(`[data-theme="${theme}"]`)')
console.log('      expect(css).toContain(v)')
console.log()

console.log('This means:')
console.log('- For each theme, it checks if the selector exists (redundantly, 7 times)')
console.log('- For each variable, it checks if the string exists anywhere (redundantly, 3 times)')
console.log()

// The actual issue: the test doesn't verify theme-specific vars
console.log('=== Test Weakness ===\n')

// Create a broken CSS that would still pass the test
const brokenCSS = `
:root, [data-theme="ivory"] {
  --bg: #F5F0E8;
}

[data-theme="mist"] {
  --bg: #EDEEF2;
}

[data-theme="dusk"] {
  --bg: #1C1A24;
}

/* Missing other variables but they're listed somewhere else */
--surface: dummy;
--border: dummy;
--text-primary: dummy;
--text-muted: dummy;
--accent: dummy;
--accent-light: dummy;
`

console.log('Example: A broken CSS file with only --bg defined per theme')
console.log('but all variable names listed elsewhere would PASS the current test.\n')

// Check what would fool the test
let foolTest = false
for (const theme of THEMES) {
  for (const v of REQUIRED_VARS) {
    if (!brokenCSS.includes(`[data-theme="${theme}"]`)) {
      foolTest = true
    }
    if (!brokenCSS.includes(v)) {
      foolTest = true
    }
  }
}

console.log(`Would broken CSS pass current test? ${!foolTest}`)

// But does it catch legitimate missing themes?
const missingMistTheme = css.replace('[data-theme="mist"]', '[data-theme="missing"]')

let wouldCatch = false
for (const theme of THEMES) {
  for (const v of REQUIRED_VARS) {
    if (!missingMistTheme.includes(`[data-theme="${theme}"]`)) {
      wouldCatch = true
    }
    if (!missingMistTheme.includes(v)) {
      wouldCatch = true
    }
  }
}

console.log(`Would test catch missing "mist" theme? ${wouldCatch}`)
