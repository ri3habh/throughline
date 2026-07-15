import fs from 'fs'

const cssFile = fs.readFileSync('styles/themes.css', 'utf-8')
console.log('=== CSS SYNTAX CHECK ===\n')

// Check for CSS syntax issues
const lines = cssFile.split('\n').filter(l => l.trim())
console.log(`Total lines: ${lines.length}`)

// Check for selector blocks
const selectorRegex = /\[[^\]]+\]|:root/g
const selectors = cssFile.match(selectorRegex) || []
console.log(`\nSelectors found: ${selectors.length}`)
selectors.forEach(s => console.log(`  ${s}`))

// Check for custom property definitions
const propRegex = /--[\w-]+:\s*[#\w\d]+;/g
const props = cssFile.match(propRegex) || []
console.log(`\nCustom properties found: ${props.length}`)

// Verify structure
const hasMissingClosingBrace = (cssFile.match(/\{/g) || []).length !== (cssFile.match(/\}/g) || []).length
console.log(`\nCSS braces balanced: ${!hasMissingClosingBrace}`)

// Check each theme
const themes = ['ivory', 'mist', 'dusk']
const requiredVars = ['--bg', '--surface', '--border', '--text-primary', '--text-muted', '--accent', '--accent-light']

console.log('\n=== THEME COMPLETENESS ===\n')
themes.forEach(theme => {
  const pattern = theme === 'ivory' ? /:root|\[data-theme="ivory"\]/ : `\[data-theme="${theme}"\]`
  const section = theme === 'ivory' 
    ? cssFile.substring(0, cssFile.indexOf('[data-theme="mist"]'))
    : cssFile.substring(cssFile.indexOf(`[data-theme="${theme}"]`), 
                       theme === 'dusk' ? cssFile.length : cssFile.indexOf(`[data-theme="${theme === 'ivory' ? 'mist' : 'dusk'}"]`))
  
  let count = 0
  requiredVars.forEach(v => {
    if (section.includes(v)) count++
  })
  console.log(`${theme}: ${count}/${requiredVars.length} required vars`)
})
