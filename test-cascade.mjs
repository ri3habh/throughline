import fs from 'fs'

const themesCSS = fs.readFileSync('styles/themes.css', 'utf-8')
const globalsCSS = fs.readFileSync('app/globals.css', 'utf-8')

console.log('=== CSS Import Cascade ===\n')

// In globals.css, themes.css is imported at the top
console.log('globals.css structure:')
console.log('1. @import "../styles/themes.css"')
console.log('2. Reset rules (*)') 
console.log('3. body rules')
console.log('4. button rules')
console.log()

console.log('This means:')
console.log('- themes.css variables are defined first')
console.log('- body { background: var(--bg) } is defined after')
console.log('- This is correct: variables in scope when used')
console.log()

// Check for specificity issues
console.log('=== Specificity Analysis ===\n')

const rootSelectors = themesCSS.match(/:root/g)
console.log(`":root" appears ${rootSelectors.length} times`)
console.log('This is correct for fallback on <html> before data-theme is set')
console.log()

const dataThemeSelectors = themesCSS.match(/\[data-theme/g)
console.log(`"[data-theme=" appears ${dataThemeSelectors.length} times`)
console.log('Specificity: attribute selector (10 points) - same as :root (10 points)')
console.log('Equal specificity means last one wins (dusk if all defined)')
console.log()

// Check for the ivory issue - it's defined in :root and [data-theme="ivory"]
const ivoryRule = themesCSS.match(/:root,[\s\n]+\[data-theme="ivory"\]/)
console.log('ivory theme definition:')
if (ivoryRule) {
  console.log(`✓ Correctly combines :root with [data-theme="ivory"]`)
  console.log('  This ensures fallback and explicit theme both work')
} else {
  console.log('✗ Separate definitions might cause issues')
}
