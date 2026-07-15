# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: writing-flow.spec.ts >> writing flow >> editor accepts input and shows word count
- Location: tests\e2e\writing-flow.spec.ts:4:7

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('.ProseMirror')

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
  3  | test.describe('writing flow', () => {
  4  |   test('editor accepts input and shows word count', async ({ page }) => {
  5  |     await page.goto('/')
  6  |     const editor = page.locator('.ProseMirror')
> 7  |     await editor.click()
     |                  ^ Error: locator.click: Test timeout of 30000ms exceeded.
  8  |     await editor.type('The lighthouse keeper stood at the edge of the world.')
  9  |     await expect(page.getByText(/\d+ words/)).toBeVisible()
  10 |   })
  11 | 
  12 |   test('highlighting text shows popover menu', async ({ page }) => {
  13 |     await page.goto('/')
  14 |     const editor = page.locator('.ProseMirror')
  15 |     await editor.click()
  16 |     await editor.type('The lighthouse keeper stood at the edge of the world.')
  17 |     // Select all text
  18 |     await page.keyboard.press('Control+A')
  19 |     await expect(page.getByText('Find echoes')).toBeVisible()
  20 |     await expect(page.getByText('Expand')).toBeVisible()
  21 |     await expect(page.getByText('Explore theme')).toBeVisible()
  22 |   })
  23 | 
  24 |   test('right panel has Throughlines header and Refresh button', async ({ page }) => {
  25 |     await page.goto('/')
  26 |     await expect(page.getByText('Throughlines')).toBeVisible()
  27 |     await expect(page.getByText('↻ Refresh')).toBeVisible()
  28 |   })
  29 | })
  30 | 
```