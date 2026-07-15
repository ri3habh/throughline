import fs from 'fs'
import path from 'path'

console.log('=== Import Path Check ===\n')

// globals.css
const globalsContent = fs.readFileSync('app/globals.css', 'utf-8')
console.log('globals.css imports:')
const importMatch = globalsContent.match(/@import\s+['"]([^'"]+)['"]/g)
if (importMatch) {
  importMatch.forEach(imp => console.log(`  ${imp}`))
  
  const importPath = globalsContent.match(/@import\s+['"]([^'"]+)['"]/)[1]
  const resolvedPath = path.resolve('app', importPath)
  const exists = fs.existsSync(resolvedPath)
  console.log(`  Resolved to: ${resolvedPath}`)
  console.log(`  File exists: ${exists}`)
} else {
  console.log('  No imports found')
}

console.log('\nlayout.tsx CSS imports:')
const layoutContent = fs.readFileSync('app/layout.tsx', 'utf-8')
const cssImports = layoutContent.match(/import\s+['"]\.\/[^'"]+\.css['"]/g) || []
if (cssImports.length > 0) {
  cssImports.forEach(imp => console.log(`  ${imp}`))
} else {
  console.log('  No CSS imports found')
}

console.log('\nTheme attribute in layout.tsx:')
const dataThemeMatch = layoutContent.match(/data-theme="([^"]+)"/)
if (dataThemeMatch) {
  console.log(`  data-theme="${dataThemeMatch[1]}"`)
} else {
  console.log('  No data-theme attribute found')
}

console.log('\nSuppressHydrationWarning in layout.tsx:')
const suppressMatch = layoutContent.includes('suppressHydrationWarning')
console.log(`  Present: ${suppressMatch}`)
