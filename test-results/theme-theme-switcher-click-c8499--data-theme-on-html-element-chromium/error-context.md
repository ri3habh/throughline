# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: theme.spec.ts >> theme switcher >> clicking theme dots changes data-theme on html element
- Location: tests\e2e\theme.spec.ts:4:7

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator:  locator('html')
Expected: "ivory"
Received: ""
Timeout:  5000ms

Call log:
  - Expect "toHaveAttribute" with timeout 5000ms
  - waiting for locator('html')
    14 × locator resolved to <html lang="en" class="geist_a71539c9-module__T19VSG__variable geist_mono_8d43a2aa-module__8Li5zG__variable h-full antialiased">…</html>
       - unexpected value "null"

```

```yaml
- document:
  - text: Powered by AWS Bedrock + Milvus RAG
  - heading "Endovascular Graft Chatbot" [level=1]
  - paragraph: AI-powered assistant for endovascular graft selection, patient matching, and product documentation Q&A
  - heading "Interactive Chat" [level=3]
  - paragraph: Conversational interface for product recommendations based on patient anatomy
  - heading "Product Search" [level=3]
  - paragraph: "Filter products by anatomical parameters: neck length, diameter, and angle"
  - heading "Document Q&A" [level=3]
  - paragraph: Ask questions about product documentation with cited sources
  - link "Start Chatting":
    - /url: /chat
  - paragraph: ⚠️ This tool provides AI-generated recommendations for informational purposes only. Always verify with official product documentation and clinical guidelines before making clinical decisions.
  - alert
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test'
  2  | 
  3  | test.describe('theme switcher', () => {
  4  |   test('clicking theme dots changes data-theme on html element', async ({ page }) => {
  5  |     await page.goto('/')
  6  |     // Default is ivory
> 7  |     await expect(page.locator('html')).toHaveAttribute('data-theme', 'ivory')
     |                                        ^ Error: expect(locator).toHaveAttribute(expected) failed
  8  |     // Click the second dot (mist)
  9  |     const dots = page.locator('[title="Cool Mist"]')
  10 |     await dots.click()
  11 |     await expect(page.locator('html')).toHaveAttribute('data-theme', 'mist')
  12 |     // Click third dot (dusk)
  13 |     await page.locator('[title="Midnight Dusk"]').click()
  14 |     await expect(page.locator('html')).toHaveAttribute('data-theme', 'dusk')
  15 |   })
  16 | 
  17 |   test('theme persists across page reload', async ({ page }) => {
  18 |     await page.goto('/')
  19 |     await page.locator('[title="Cool Mist"]').click()
  20 |     await expect(page.locator('html')).toHaveAttribute('data-theme', 'mist')
  21 |     await page.reload()
  22 |     await expect(page.locator('html')).toHaveAttribute('data-theme', 'mist')
  23 |   })
  24 | })
  25 | 
```