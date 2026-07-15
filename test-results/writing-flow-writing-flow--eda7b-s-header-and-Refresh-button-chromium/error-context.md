# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: writing-flow.spec.ts >> writing flow >> right panel has Throughlines header and Refresh button
- Location: tests\e2e\writing-flow.spec.ts:24:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Throughlines')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByText('Throughlines')

```

```yaml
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
  - button "Start Chatting"
- paragraph: ⚠️ This tool provides AI-generated recommendations for informational purposes only. Always verify with official product documentation and clinical guidelines before making clinical decisions.
- alert
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test'
  2  | 
  3  | test.describe('writing flow', () => {
  4  |   test('editor accepts input and shows word count', async ({ page }) => {
  5  |     await page.goto('/')
  6  |     const editor = page.locator('.ProseMirror')
  7  |     await editor.click()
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
> 26 |     await expect(page.getByText('Throughlines')).toBeVisible()
     |                                                  ^ Error: expect(locator).toBeVisible() failed
  27 |     await expect(page.getByText('↻ Refresh')).toBeVisible()
  28 |   })
  29 | })
  30 | 
```