import fs from 'fs'

const REQUIRED_VARS = [
  '--bg', '--surface', '--border',
  '--text-primary', '--text-muted', '--accent', '--accent-light',
]

const THEMES = ['ivory', 'mist', 'dusk']

const css = fs.readFileSync('styles/themes.css', 'utf-8')

console.log('=== Current Test Logic Analysis ===\n')

// The current test does this:
// for each theme:
//   for each var:
//     expect(css).toContain(`[data-theme="${theme}"]`)  <- checks if selector exists at all
//     expect(css).toContain(var)  <- checks if variable exists at all

let issues = []
for (const theme of THEMES) {
  for (const v of REQUIRED_VARS) {
    const hasSelector = css.includes(`[data-theme="${theme}"]`)
    const hasVar = css.includes(v)
    
    if (!hasSelector) issues.push(`Missing selector: [data-theme="${theme}"]`)
    if (!hasVar) issues.push(`Missing variable: ${v}`)
  }
}

console.log(`Issues found: ${issues.length}`)
if (issues.length > 0) {
  issues.forEach(issue => console.log(`  - ${issue}`))
}

// Better validation: each theme should have each var defined
console.log('\n=== Better Validation ===\n')

const themeBlocks = {}
THEMES.forEach(theme => {
  const pattern = theme === 'ivory' 
    ? /(:root,[\s\S]*?\[data-theme="ivory"\]\s*\{[\s\S]*?\})/
    : new RegExp(`\[data-theme="${theme}"\]\s*\{([^}]*)\}`)
  
  const match = css.match(pattern)
  if (!match) {
    console.log(`${theme}: BLOCK NOT FOUND`)
    return
  }
  
  const block = match[0]
  let definedVars = 0
  REQUIRED_VARS.forEach(v => {
    if (block.includes(v)) definedVars++
  })
  console.log(`${theme}: ${definedVars}/${REQUIRED_VARS.length} required vars defined`)
})
