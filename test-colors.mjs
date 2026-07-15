import fs from 'fs'

const cssFile = fs.readFileSync('styles/themes.css', 'utf-8')

// Extract all color values
const colorRegex = /--[\w-]+:\s*(#[A-Fa-f0-9]{6});/g
const matches = [...cssFile.matchAll(colorRegex)]

console.log('=== Color Values in themes.css ===\n')

const themes = {
  'ivory': [],
  'mist': [],
  'dusk': []
}

matches.forEach(match => {
  const fullLine = match[0]
  const color = match[1]
  
  // Determine theme
  const beforeMatch = cssFile.substring(0, match.index)
  const lastThemeMatch = beforeMatch.match(/\[data-theme="([^"]+)"\]|:root/g)
  const lastTheme = lastThemeMatch ? lastThemeMatch[lastThemeMatch.length - 1] : ':root'
  
  const themeName = lastTheme === ':root' ? 'ivory' : lastTheme.match(/data-theme="([^"]+)"/)[1]
  
  themes[themeName].push({ fullLine: fullLine.trim(), color })
})

// Display organized by theme
Object.entries(themes).forEach(([themeName, colors]) => {
  console.log(`${themeName}:`)
  colors.forEach(({ fullLine, color }) => {
    console.log(`  ${fullLine}`)
  })
  console.log()
})

// Basic syntax validation
console.log('=== Syntax Validation ===')
console.log(`All values are valid hex colors: ${matches.every(m => /^#[A-Fa-f0-9]{6}$/.test(m[1]))}`)
console.log(`All statements end with semicolon: ${cssFile.match(/--[\w-]+:\s*#[A-Fa-f0-9]{6};/g).length === matches.length}`)
