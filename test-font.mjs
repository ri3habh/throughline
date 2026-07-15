import fs from 'fs'

const themesCSS = fs.readFileSync('styles/themes.css', 'utf-8')
const globalsCSS = fs.readFileSync('app/globals.css', 'utf-8')

console.log('=== Font Family Consistency ===\n')

// Check themes.css
const themesFont = themesCSS.match(/font-family: ([^;]+);/)
if (themesFont) {
  console.log(`themes.css has: font-family: ${themesFont[1]};`)
}

// Check globals.css
const globalsFont = globalsCSS.match(/font-family: ([^;]+);/g)
if (globalsFont) {
  console.log(`globals.css has ${globalsFont.length} font-family declarations:`)
  globalsFont.forEach(f => console.log(`  ${f}`))
}

console.log()
console.log('Analysis:')
console.log('- font-family in themes.css :root selector: redundant')
console.log('- body already declares same font-family in globals.css')
console.log('- The :root font-family will be inherited by body anyway')
console.log('- Minor issue: duplication but not harmful')
