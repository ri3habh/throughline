# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: theme.spec.ts >> theme switcher >> theme persists across page reload
- Location: tests\e2e\theme.spec.ts:17:7

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('[title="Cool Mist"]')

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e3]:
    - generic [ref=e4]:
      - generic [ref=e5]: Powered by AWS Bedrock + Milvus RAG
      - heading "Endovascular Graft Chatbot" [level=1] [ref=e7]:
        - text: Endovascular Graft
        - text: Chatbot
      - paragraph [ref=e8]: AI-powered assistant for endovascular graft selection, patient matching, and product documentation Q&A
    - generic [ref=e9]:
      - generic [ref=e10]:
        - img [ref=e12]
        - heading "Interactive Chat" [level=3] [ref=e14]
        - paragraph [ref=e15]: Conversational interface for product recommendations based on patient anatomy
      - generic [ref=e16]:
        - img [ref=e18]
        - heading "Product Search" [level=3] [ref=e21]
        - paragraph [ref=e22]: "Filter products by anatomical parameters: neck length, diameter, and angle"
      - generic [ref=e23]:
        - img [ref=e25]
        - heading "Document Q&A" [level=3] [ref=e28]
        - paragraph [ref=e29]: Ask questions about product documentation with cited sources
    - link "Start Chatting" [ref=e31] [cursor=pointer]:
      - /url: /chat
      - button "Start Chatting" [ref=e32]:
        - text: Start Chatting
        - img
    - paragraph [ref=e33]: ⚠️ This tool provides AI-generated recommendations for informational purposes only. Always verify with official product documentation and clinical guidelines before making clinical decisions.
  - button "Open Next.js Dev Tools" [ref=e39] [cursor=pointer]:
    - img [ref=e40]
  - alert [ref=e43]
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test'
  2  | 
  3  | test.describe('theme switcher', () => {
  4  |   test('clicking theme dots changes data-theme on html element', async ({ page }) => {
  5  |     await page.goto('/')
  6  |     // Default is ivory
  7  |     await expect(page.locator('html')).toHaveAttribute('data-theme', 'ivory')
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
> 19 |     await page.locator('[title="Cool Mist"]').click()
     |                                               ^ Error: locator.click: Test timeout of 30000ms exceeded.
  20 |     await expect(page.locator('html')).toHaveAttribute('data-theme', 'mist')
  21 |     await page.reload()
  22 |     await expect(page.locator('html')).toHaveAttribute('data-theme', 'mist')
  23 |   })
  24 | })
  25 | 
```